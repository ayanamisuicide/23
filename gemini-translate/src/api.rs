//! Async Gemini API client strictly tuned for RU (incoming) <-> EN (outgoing),
//! with per-model health status, forced model testing, and explicit target overrides.

use gemini_translate_core::{
   INCOMING_LANG, OUTGOING_LANG, build_generate_content_body, build_generate_content_url,
   build_models_url, build_release_wasm_url,
   cache::CachedTranslation,
   classify_gemini_error, extract_gemini_response_text, is_newer_version,
   models::{
      ModelInfo, ThinkingConfig, apply_preferred_model, build_thinking_config,
      filter_raw_gemini_models, get_model_tier, parse_api_keys,
   },
   parse_latest_release_tag, parse_models_page,
   prompt::{
      SinglePromptInput, TranslationDirection, build_glossary_rules,
      build_single_translation_prompt, build_translation_cache_key,
   },
   quota::{get_key_fingerprint, make_key_cooldown_key, make_scoped_cooldown_key},
   text_guard::{is_russian, protect_discord_tokens, restore_discord_tokens},
};

use crate::{
   settings::PluginOptions,
   state::{STATE, UpdateInfo},
   sunbird::plugin::{
      host::now,
      http::{Method, Request as HttpRequest, fetch},
      log::{Level, write as log_write},
   },
};

const REPO_SLUG: &str = "ayanamisuicide/23";
const LATEST_RELEASE_URL: &str = "https://api.github.com/repos/ayanamisuicide/23/releases/latest";
const UPDATE_CHECK_INTERVAL_MS: u64 = 6 * 60 * 60 * 1000;
const MODELS_CACHE_TTL_MS: u64 = 6 * 60 * 60 * 1000;
const MAX_MODEL_PAGES: usize = 10;
const RATE_LIMIT_COOLDOWN_MS: u64 = 65_000;
const OVERLOADED_COOLDOWN_MS: u64 = 60_000;
const ERROR_COOLDOWN_MS: u64 = 10 * 60 * 1000;
const KEY_ERROR_COOLDOWN_MS: u64 = 5 * 60 * 1000;
const SPEED_TEST_SAMPLE: &str = "Hello! Everything works smoothly and fast.";

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TargetOverride {
   Auto,
   Russian,
   English,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ModelStatus {
   Pinned,
   ActiveAuto,
   CooldownSecs(u64),
   Exhausted,
   Ready,
}

#[derive(Debug, Clone)]
pub struct TranslationResult {
   pub translated:  String,
   pub used_model:  String,
   pub latency_ms:  u64,
   pub target_lang: String,
   pub cached:      bool,
}

#[derive(Debug, Clone)]
struct ModelAttempt {
   model:        ModelInfo,
   api_key:      String,
   key_fp:       String,
   cooldown_key: String,
}

pub async fn fetch_and_filter_models(
   options: &PluginOptions,
   reset_cooldowns: bool,
) -> Result<Vec<ModelInfo>, String> {
   let keys = parse_api_keys(&options.api_key, &options.extra_api_keys);
   if keys.is_empty() {
      return Err("Gemini API Key не задан в настройках плагина".to_owned());
   }

   let mut last_err = String::from("Не удалось загрузить модели Gemini.");

   for api_key in &keys {
      match fetch_models_with_key(&options.api_base_url, api_key).await {
         Ok(raw_models) => {
            let ranked = filter_raw_gemini_models(&raw_models);
            if ranked.is_empty() {
               last_err = "API не вернул текстовых моделей Gemini.".to_owned();
               continue;
            }
            STATE.with_borrow_mut(|state| {
               if reset_cooldowns {
                  state.cooldowns.reset_all();
               }
               state.models = ranked.clone();
               state.models_updated_ms = now();
               state.persist_models();
            });
            PluginOptions::define_with_models(&ranked);
            return Ok(ranked);
         },
         Err(err) => {
            last_err = err;
         },
      }
   }

   Err(last_err)
}

async fn fetch_models_with_key(
   api_base: &str,
   api_key: &str,
) -> Result<Vec<gemini_translate_core::models::RawModel>, String> {
   let mut raw_models = Vec::new();
   let mut page_token: Option<String> = None;

   for _ in 0..MAX_MODEL_PAGES {
      let url = build_models_url(api_base, page_token.as_deref());
      let resp = fetch(HttpRequest {
         method:  Method::Get,
         url,
         headers: vec![("x-goog-api-key".to_owned(), api_key.to_owned())],
         body:    None,
      })
      .await
      .map_err(|e| format!("Network error: {e:?}"))?;

      let body = String::from_utf8_lossy(&resp.body);
      if resp.status < 200 || resp.status >= 300 {
         return Err(classify_gemini_error(resp.status, &body).detail);
      }

      let Some((page, next)) = parse_models_page(&body) else {
         return Err("Некорректный JSON в ответе /models.".to_owned());
      };
      raw_models.extend(page);
      match next {
         Some(tok) if !tok.is_empty() => page_token = Some(tok),
         _ => break,
      }
   }

   Ok(raw_models)
}

async fn get_available_attempts(
   options: &PluginOptions,
   force_model: Option<&str>,
) -> Result<Vec<ModelAttempt>, String> {
   let keys = parse_api_keys(&options.api_key, &options.extra_api_keys);
   if keys.is_empty() {
      return Err("Gemini API Key не задан в настройках плагина".to_owned());
   }

   if let Some(target_id) = force_model.map(str::trim).filter(|s| !s.is_empty()) {
      let model = STATE
         .with_borrow(|s| s.models.iter().find(|m| m.short_id == target_id).cloned())
         .unwrap_or_else(|| ModelInfo {
            name:         format!("models/{target_id}"),
            short_id:     target_id.to_owned(),
            display_name: target_id.to_owned(),
            tier:         get_model_tier(target_id),
         });

      let attempts = keys
         .iter()
         .map(|api_key| {
            let key_fp = get_key_fingerprint(api_key);
            let cooldown_key = make_scoped_cooldown_key(&model.short_id, &key_fp);
            ModelAttempt {
               model: model.clone(),
               api_key: api_key.clone(),
               key_fp,
               cooldown_key,
            }
         })
         .collect();
      return Ok(attempts);
   }

   let (mut pool, updated_ms) = STATE.with_borrow(|s| (s.models.clone(), s.models_updated_ms));
   let now_ms = now();
   if pool.is_empty() || now_ms.saturating_sub(updated_ms) > MODELS_CACHE_TTL_MS {
      match fetch_and_filter_models(options, false).await {
         Ok(fresh) => pool = fresh,
         Err(err) if pool.is_empty() => return Err(err),
         Err(err) => {
            log_write(
               Level::Warn,
               &format!("gemini-translate: model refresh failed, using cached list: {err}"),
            );
         },
      }
   }

   if pool.is_empty() {
      return Err("Нет доступных моделей Gemini.".to_owned());
   }

   let ordered = apply_preferred_model(&pool, &options.preferred_model);

   STATE.with_borrow_mut(|state| {
      let key_pairs: Vec<(String, String)> = keys
         .iter()
         .map(|k| (k.clone(), get_key_fingerprint(k)))
         .collect();

      let active_keys: Vec<(String, String)> = key_pairs
         .iter()
         .filter(|(_, fp)| !state.cooldowns.is_on_cooldown(&make_key_cooldown_key(fp), now_ms))
         .cloned()
         .collect();

      let candidate_keys = if active_keys.is_empty() {
         for (_, fp) in &key_pairs {
            state.cooldowns.clear_cooldown(&make_key_cooldown_key(fp));
         }
         key_pairs
      } else {
         active_keys
      };

      let mut eligible = Vec::new();
      let mut ready = Vec::new();

      for model in &ordered {
         for (api_key, key_fp) in &candidate_keys {
            if state.cooldowns.is_exhausted(key_fp, &model.short_id) {
               continue;
            }
            let cooldown_key = make_scoped_cooldown_key(&model.short_id, key_fp);
            let attempt = ModelAttempt {
               model:        model.clone(),
               api_key:      api_key.clone(),
               key_fp:       key_fp.clone(),
               cooldown_key: cooldown_key.clone(),
            };
            if !state.cooldowns.is_on_cooldown(&cooldown_key, now_ms) {
               ready.push(attempt.clone());
            }
            eligible.push(attempt);
         }
      }

      if eligible.is_empty() {
         return Err(
            "Все модели исчерпаны в этой сессии — нажми «Сброс» во вкладке Модели".to_owned(),
         );
      }

      if !ready.is_empty() {
         return Ok(ready);
      }

      eligible.sort_by_key(|a| state.cooldowns.cooldown_until(&a.cooldown_key));
      let earliest = eligible.remove(0);
      state.cooldowns.clear_cooldown(&earliest.cooldown_key);
      Ok(vec![earliest])
   })
}

fn resolve_thinking(short_id: &str) -> Option<ThinkingConfig> {
   STATE.with_borrow(|state| {
      if let Some(pref) = state.thinking_prefs.get(short_id) {
         return *pref;
      }
      build_thinking_config(short_id, true)
   })
}

async fn call_generate_content(
   options: &PluginOptions,
   attempt: &ModelAttempt,
   prompt: &str,
) -> Result<(String, u64), String> {
   let url = build_generate_content_url(&options.api_base_url, &attempt.model.short_id);
   let mut thinking = resolve_thinking(&attempt.model.short_id);
   let mut tried_alt_thinking = false;

   for _ in 0..3 {
      let body = build_generate_content_body(prompt, thinking);
      let started = now();
      let resp = match fetch(HttpRequest {
         method:  Method::Post,
         url:     url.clone(),
         headers: vec![
            ("Content-Type".to_owned(), "application/json".to_owned()),
            ("x-goog-api-key".to_owned(), attempt.api_key.clone()),
         ],
         body:    Some(body.into_bytes()),
      })
      .await
      {
         Ok(r) => r,
         Err(err) => {
            let now_ms = now();
            STATE.with_borrow_mut(|state| {
               state
                  .cooldowns
                  .set_cooldown(&attempt.cooldown_key, OVERLOADED_COOLDOWN_MS, now_ms);
            });
            return Err(format!("Network error: {err:?}"));
         },
      };

      let latency = now().saturating_sub(started);
      let resp_text = String::from_utf8_lossy(&resp.body);

      if (200..300).contains(&resp.status) {
         if let Some(text) = extract_gemini_response_text(&resp_text) {
            STATE.with_borrow_mut(|state| {
               state
                  .cooldowns
                  .record_success(&attempt.key_fp, &attempt.model.short_id);
            });
            return Ok((text, latency));
         }
         return Err("Gemini вернул пустой ответ.".to_owned());
      }

      let err = classify_gemini_error(resp.status, &resp_text);
      if err.is_config_error
         && let Some(curr) = thinking
      {
         if !tried_alt_thinking {
            tried_alt_thinking = true;
            let alt = curr.alternative();
            thinking = Some(alt);
            STATE.with_borrow_mut(|s| {
               s.thinking_prefs
                  .insert(attempt.model.short_id.clone(), Some(alt));
            });
            continue;
         }
         thinking = None;
         STATE.with_borrow_mut(|s| {
            s.thinking_prefs
               .insert(attempt.model.short_id.clone(), None);
         });
         continue;
      }

      let now_ms = now();
      STATE.with_borrow_mut(|state| {
         if err.is_invalid_key {
            state.cooldowns.set_cooldown(
               &make_key_cooldown_key(&attempt.key_fp),
               KEY_ERROR_COOLDOWN_MS,
               now_ms,
            );
         } else if err.is_no_quota || err.is_daily_limit {
            state
               .cooldowns
               .mark_session_exhausted(&attempt.key_fp, &attempt.model.short_id);
         } else if err.is_overloaded {
            let cd = err
               .retry_after_ms
               .unwrap_or(OVERLOADED_COOLDOWN_MS)
               .max(45_000);
            state
               .cooldowns
               .set_cooldown(&attempt.cooldown_key, cd, now_ms);
         } else if err.is_rate_limited {
            let cd = err
               .retry_after_ms
               .unwrap_or(RATE_LIMIT_COOLDOWN_MS)
               .max(15_000);
            state
               .cooldowns
               .set_cooldown(&attempt.cooldown_key, cd, now_ms);
         } else {
            state
               .cooldowns
               .set_cooldown(&attempt.cooldown_key, ERROR_COOLDOWN_MS, now_ms);
         }
      });

      return Err(err.detail);
   }

   Err("Ошибка после фолбэка thinkingConfig.".to_owned())
}

pub async fn translate_text(
   text: &str,
   options: &PluginOptions,
   direction: TranslationDirection,
   allow_two_way: bool,
   context_lines: &[String],
   reply_context: Option<&str>,
   bypass_cache: bool,
) -> Result<TranslationResult, String> {
   translate_text_ex(
      text,
      options,
      direction,
      allow_two_way,
      TargetOverride::Auto,
      context_lines,
      reply_context,
      bypass_cache,
      None,
   )
   .await
}

#[allow(clippy::too_many_arguments)]
pub async fn translate_text_ex(
   text: &str,
   options: &PluginOptions,
   direction: TranslationDirection,
   allow_two_way: bool,
   target_override: TargetOverride,
   context_lines: &[String],
   reply_context: Option<&str>,
   bypass_cache: bool,
   force_model: Option<&str>,
) -> Result<TranslationResult, String> {
   let trimmed = text.trim();
   if trimmed.is_empty() {
      return Err("Нечего переводить.".to_owned());
   }

   let protected = protect_discord_tokens(trimmed);
   if !protected.has_translatable {
      return Err("Нет переводимого текста.".to_owned());
   }

   let target_lang = match target_override {
      TargetOverride::Russian => INCOMING_LANG,
      TargetOverride::English => OUTGOING_LANG,
      TargetOverride::Auto => match direction {
         TranslationDirection::Outgoing => OUTGOING_LANG,
         TranslationDirection::Incoming => {
            if allow_two_way && options.smart_two_way && is_russian(trimmed) {
               OUTGOING_LANG
            } else {
               INCOMING_LANG
            }
         },
      },
   };

   let prompt_mode = if target_lang == OUTGOING_LANG {
      TranslationDirection::Outgoing
   } else {
      TranslationDirection::Incoming
   };

   let glossary_block = build_glossary_rules(&options.glossary, trimmed);
   let built = build_single_translation_prompt(&SinglePromptInput {
      custom_prompt:    &options.custom_prompt,
      target_lang,
      masked:           &protected.masked,
      has_placeholders: !protected.tokens.is_empty(),
      glossary_block:   &glossary_block,
      context_lines:    if options.context_enabled {
         context_lines
      } else {
         &[]
      },
      reply_context:    if options.context_enabled {
         reply_context
      } else {
         None
      },
      mode:             prompt_mode,
   });

   let cache_key = build_translation_cache_key(
      target_lang,
      options.custom_prompt.trim(),
      &glossary_block,
      &built.context_block,
      trimmed,
   );

   if !bypass_cache
      && force_model.is_none()
      && let Some(hit) = STATE.with_borrow_mut(|s| s.cache.get(&cache_key))
   {
      return Ok(TranslationResult {
         translated:  hit.translated,
         used_model:  hit.used_model,
         latency_ms:  0,
         target_lang: hit.target_lang,
         cached:      true,
      });
   }

   let attempts = get_available_attempts(options, force_model).await?;
   let mut last_error = String::from("Все модели Gemini недоступны.");

   for attempt in &attempts {
      match call_generate_content(options, attempt, &built.prompt).await {
         Ok((raw_translated, latency_ms)) => {
            let restored = restore_discord_tokens(&raw_translated, &protected.tokens);
            let final_text = restored.trim().to_owned();
            if final_text.is_empty() {
               last_error = "Пустой перевод.".to_owned();
               continue;
            }
            if force_model.is_none() {
               STATE.with_borrow_mut(|state| {
                  state.cache.insert(
                     cache_key.clone(),
                     CachedTranslation {
                        translated:  final_text.clone(),
                        used_model:  attempt.model.short_id.clone(),
                        target_lang: target_lang.to_owned(),
                     },
                  );
               });
            }
            return Ok(TranslationResult {
               translated:  final_text,
               used_model:  attempt.model.short_id.clone(),
               latency_ms,
               target_lang: target_lang.to_owned(),
               cached:      false,
            });
         },
         Err(detail) => {
            last_error = format!("{}: {detail}", attempt.model.short_id);
         },
      }
   }

   Err(last_error)
}

pub async fn run_speed_test(options: &PluginOptions) -> Result<TranslationResult, String> {
   translate_text(
      SPEED_TEST_SAMPLE,
      options,
      TranslationDirection::Incoming,
      false,
      &[],
      None,
      true,
   )
   .await
}

pub async fn run_model_ping(
   options: &PluginOptions,
   short_id: &str,
) -> Result<TranslationResult, String> {
   translate_text_ex(
      SPEED_TEST_SAMPLE,
      options,
      TranslationDirection::Incoming,
      false,
      TargetOverride::Russian,
      &[],
      None,
      true,
      Some(short_id),
   )
   .await
}

#[must_use]
pub fn active_top_model_label(options: &PluginOptions) -> String {
   STATE.with_borrow(|state| {
      if state.models.is_empty() {
         return "auto (загрузится при первом переводе)".to_owned();
      }
      let ordered = apply_preferred_model(&state.models, &options.preferred_model);
      ordered
         .first()
         .map_or_else(|| "none".to_owned(), |m| m.short_id.clone())
   })
}

/// Computes live health status for one model across the configured API key pool.
#[must_use]
pub fn model_status_for(
   options: &PluginOptions,
   short_id: &str,
   is_top_auto: bool,
) -> ModelStatus {
   let is_pinned = !options.preferred_model.is_empty() && options.preferred_model == short_id;
   let keys = parse_api_keys(&options.api_key, &options.extra_api_keys);
   if keys.is_empty() {
      return if is_pinned {
         ModelStatus::Pinned
      } else if is_top_auto {
         ModelStatus::ActiveAuto
      } else {
         ModelStatus::Ready
      };
   }

   let now_ms = now();
   STATE.with_borrow(|state| {
      let mut all_exhausted = true;
      let mut earliest_cd_until: Option<u64> = None;
      let mut any_ready = false;

      for key in &keys {
         let fp = get_key_fingerprint(key);
         if state.cooldowns.is_exhausted(&fp, short_id) {
            continue;
         }
         all_exhausted = false;
         let scoped = make_scoped_cooldown_key(short_id, &fp);
         if state.cooldowns.is_on_cooldown(&scoped, now_ms) {
            let until = state.cooldowns.cooldown_until(&scoped);
            earliest_cd_until = Some(match earliest_cd_until {
               Some(prev) => prev.min(until),
               None => until,
            });
         } else {
            any_ready = true;
            break;
         }
      }

      if any_ready {
         if is_pinned {
            ModelStatus::Pinned
         } else if is_top_auto && options.preferred_model.is_empty() {
            ModelStatus::ActiveAuto
         } else {
            ModelStatus::Ready
         }
      } else if all_exhausted {
         ModelStatus::Exhausted
      } else {
         let rem_ms = earliest_cd_until.unwrap_or(now_ms).saturating_sub(now_ms);
         ModelStatus::CooldownSecs((rem_ms / 1000).max(1))
      }
   })
}

/// Checks GitHub Releases for a newer version of `gemini-translate`.
/// Returns `Ok(Some(UpdateInfo))` when a newer version exists, or `Ok(None)` when up to date.
pub async fn check_for_plugin_update(force: bool) -> Result<Option<UpdateInfo>, String> {
   let now_ms = now();
   if !force {
      let cached = STATE.with_borrow(|s| {
         if s.last_update_check_ms > 0
            && now_ms.saturating_sub(s.last_update_check_ms) < UPDATE_CHECK_INTERVAL_MS
         {
            Some(s.update_available.clone())
         } else {
            None
         }
      });
      if let Some(existing) = cached {
         return Ok(existing);
      }
   }

   let resp = fetch(HttpRequest {
      method:  Method::Get,
      url:     LATEST_RELEASE_URL.to_owned(),
      headers: vec![
         (
            "Accept".to_owned(),
            "application/vnd.github+json".to_owned(),
         ),
         (
            "User-Agent".to_owned(),
            format!("gemini-translate/{}", env!("CARGO_PKG_VERSION")),
         ),
      ],
      body:    None,
   })
   .await
   .map_err(|e| format!("Ошибка сети: {e:?}"))?;

   if resp.status < 200 || resp.status >= 300 {
      return Err(format!("GitHub API HTTP {}", resp.status));
   }

   let body = String::from_utf8_lossy(&resp.body);
   let Some(tag) = parse_latest_release_tag(&body) else {
      return Err("Не удалось прочитать версию релиза.".to_owned());
   };

   let update = if is_newer_version(env!("CARGO_PKG_VERSION"), &tag) {
      Some(UpdateInfo {
         wasm_url: build_release_wasm_url(REPO_SLUG, &tag),
         tag,
      })
   } else {
      None
   };

   STATE.with_borrow_mut(|state| {
      state.last_update_check_ms = now_ms;
      state.update_available = update.clone();
   });

   Ok(update)
}
