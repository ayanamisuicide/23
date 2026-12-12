//! Async Gemini API client with key pool rotation, model ranking/pinning,
//! thinkingConfig fallback, batch JSON history translation, and quota tracking.

use std::collections::HashMap;

use gemini_translate_core::{
   build_generate_content_body, build_generate_content_url, build_models_url,
   cache::CachedTranslation,
   classify_gemini_error, extract_gemini_response_text,
   models::{
      ModelInfo, ThinkingConfig, apply_preferred_model, build_thinking_config,
      filter_raw_gemini_models, parse_api_keys,
   },
   parse_models_page,
   prompt::{
      BATCH_MAX_CHARS, BATCH_MAX_ITEMS, PreparedBatchItem, SinglePromptInput, TranslationDirection,
      build_batch_translation_prompt, build_glossary_rules, build_single_translation_prompt,
      build_translation_cache_key, chunk_batch_items, parse_batch_json,
   },
   quota::{get_key_fingerprint, make_key_cooldown_key, make_scoped_cooldown_key},
   text_guard::{is_already_in_target_script, protect_discord_tokens, restore_discord_tokens},
};

use crate::{
   settings::PluginOptions,
   state::STATE,
   sunbird::plugin::{
      host::now,
      http::{Method, Request as HttpRequest, fetch},
      log::{Level, write as log_write},
   },
};

const MODELS_CACHE_TTL_MS: u64 = 6 * 60 * 60 * 1000;
const MAX_MODEL_PAGES: usize = 10;
const RATE_LIMIT_COOLDOWN_MS: u64 = 65_000;
const OVERLOADED_COOLDOWN_MS: u64 = 60_000;
const ERROR_COOLDOWN_MS: u64 = 10 * 60 * 1000;
const KEY_ERROR_COOLDOWN_MS: u64 = 5 * 60 * 1000;
const SPEED_TEST_SAMPLE: &str = "Hello! Everything works smoothly and fast.";

#[derive(Debug, Clone)]
pub struct TranslationResult {
   pub translated:  String,
   pub used_model:  String,
   pub target_lang: String,
   pub latency_ms:  u64,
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
      return Err("Gemini API Key is not set in plugin settings.".to_owned());
   }

   let mut last_err = String::from("Failed to fetch Gemini models.");

   for api_key in &keys {
      match fetch_models_with_key(&options.api_base_url, api_key).await {
         Ok(raw_models) => {
            let ranked = filter_raw_gemini_models(&raw_models);
            if ranked.is_empty() {
               last_err = "No suitable Gemini text models returned.".to_owned();
               continue;
            }
            STATE.with_borrow_mut(|state| {
               if reset_cooldowns {
                  state.quota.reset_all_cooldowns();
                  state.persist_quota();
               }
               state.models = ranked.clone();
               state.models_updated_ms = now();
               state.persist_models();
            });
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
         let parsed = classify_gemini_error(resp.status, &body);
         return Err(parsed.detail);
      }

      let Some((page, next)) = parse_models_page(&body) else {
         return Err("Invalid JSON in Gemini /models response.".to_owned());
      };
      raw_models.extend(page);
      match next {
         Some(tok) if !tok.is_empty() => page_token = Some(tok),
         _ => break,
      }
   }

   Ok(raw_models)
}

async fn get_available_attempts(options: &PluginOptions) -> Result<Vec<ModelAttempt>, String> {
   let keys = parse_api_keys(&options.api_key, &options.extra_api_keys);
   if keys.is_empty() {
      return Err("Gemini API Key is not set in plugin settings.".to_owned());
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
      return Err("No suitable Gemini models available.".to_owned());
   }

   let ordered = apply_preferred_model(&pool, &options.preferred_model);
   let disabled = options.disabled_model_set();
   let active_models: Vec<ModelInfo> = ordered
      .into_iter()
      .filter(|m| !disabled.contains(&m.short_id))
      .collect();

   if active_models.is_empty() {
      return Err("All Gemini models are disabled in settings.".to_owned());
   }

   STATE.with_borrow_mut(|state| {
      state.quota.ensure_day(now_ms);
      let key_pairs: Vec<(String, String)> = keys
         .iter()
         .map(|k| (k.clone(), get_key_fingerprint(k)))
         .collect();

      let active_keys: Vec<(String, String)> = key_pairs
         .iter()
         .filter(|(_, fp)| !state.quota.is_on_cooldown(&make_key_cooldown_key(fp), now_ms))
         .cloned()
         .collect();

      let candidate_keys = if active_keys.is_empty() {
         for (_, fp) in &key_pairs {
            state.quota.clear_cooldown(&make_key_cooldown_key(fp));
         }
         key_pairs
      } else {
         active_keys
      };

      let mut eligible = Vec::new();
      let mut ready = Vec::new();

      // Priority: preferred > Flash > Lite > Pro > Gemma; rotate keys before downgrading model.
      for model in &active_models {
         for (api_key, key_fp) in &candidate_keys {
            if state.quota.is_no_quota(key_fp, &model.short_id) {
               continue;
            }
            let cooldown_key = make_scoped_cooldown_key(&model.short_id, key_fp);
            let attempt = ModelAttempt {
               model:        model.clone(),
               api_key:      api_key.clone(),
               key_fp:       key_fp.clone(),
               cooldown_key: cooldown_key.clone(),
            };
            if !state.quota.is_on_cooldown(&cooldown_key, now_ms) {
               ready.push(attempt.clone());
            }
            eligible.push(attempt);
         }
      }

      if eligible.is_empty() {
         return Err("All configured models have no free-tier quota on your keys.".to_owned());
      }

      if !ready.is_empty() {
         return Ok(ready);
      }

      // Every model/key pair is on cooldown: pick the one expiring soonest.
      eligible.sort_by_key(|a| state.quota.cooldown_until(&a.cooldown_key));
      let earliest = eligible.remove(0);
      state.quota.clear_cooldown(&earliest.cooldown_key);
      Ok(vec![earliest])
   })
}

fn resolve_thinking(short_id: &str, fast_mode: bool) -> Option<ThinkingConfig> {
   if !fast_mode {
      return None;
   }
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
   response_mime: Option<&str>,
) -> Result<(String, u64), (String, bool)> {
   let url = build_generate_content_url(&options.api_base_url, &attempt.model.short_id);
   let mut thinking = resolve_thinking(&attempt.model.short_id, options.fast_mode);
   let mut mime = response_mime;
   let mut tried_alt_thinking = false;

   for _ in 0..3 {
      let body = build_generate_content_body(prompt, thinking, mime);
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
                  .quota
                  .set_cooldown(&attempt.cooldown_key, OVERLOADED_COOLDOWN_MS, now_ms);
            });
            return Err((format!("Network error: {err:?}"), true));
         },
      };

      let latency = now().saturating_sub(started);
      let resp_text = String::from_utf8_lossy(&resp.body);

      if (200..300).contains(&resp.status) {
         if let Some(text) = extract_gemini_response_text(&resp_text) {
            let now_ms = now();
            STATE.with_borrow_mut(|state| {
               state
                  .quota
                  .record_success(&attempt.key_fp, &attempt.model.short_id, now_ms);
               state.persist_quota();
            });
            return Ok((text, latency));
         }
         return Err(("Gemini returned an empty response.".to_owned(), true));
      }

      let err = classify_gemini_error(resp.status, &resp_text);
      if err.is_config_error {
         if mime.is_some() {
            mime = None;
            continue;
         }
         if let Some(curr) = thinking {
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
      }

      let now_ms = now();
      STATE.with_borrow_mut(|state| {
         if err.is_invalid_key {
            state.quota.set_cooldown(
               &make_key_cooldown_key(&attempt.key_fp),
               KEY_ERROR_COOLDOWN_MS,
               now_ms,
            );
         } else if err.is_no_quota {
            state
               .quota
               .mark_no_quota(&attempt.key_fp, &attempt.model.short_id);
         } else if err.is_daily_limit {
            state
               .quota
               .mark_daily_exhausted(&attempt.key_fp, &attempt.model.short_id, now_ms);
         } else if err.is_overloaded {
            let cd = err.retry_after_ms.unwrap_or(OVERLOADED_COOLDOWN_MS).max(45_000);
            state.quota.set_cooldown(&attempt.cooldown_key, cd, now_ms);
         } else if err.is_rate_limited {
            let cd = err.retry_after_ms.unwrap_or(RATE_LIMIT_COOLDOWN_MS).max(15_000);
            state.quota.set_cooldown(&attempt.cooldown_key, cd, now_ms);
         } else {
            state
               .quota
               .set_cooldown(&attempt.cooldown_key, ERROR_COOLDOWN_MS, now_ms);
         }
         state.persist_quota();
      });

      return Err((err.detail, true));
   }

   Err(("Failed after generationConfig fallbacks.".to_owned(), true))
}

pub async fn translate_text(
   text: &str,
   options: &PluginOptions,
   explicit_target_lang: Option<&str>,
   disable_two_way: bool,
   context_lines: &[String],
   reply_context: Option<&str>,
   mode: TranslationDirection,
   bypass_cache: bool,
) -> Result<TranslationResult, String> {
   let trimmed = text.trim();
   if trimmed.is_empty() {
      return Err("Nothing to translate.".to_owned());
   }

   let protected = protect_discord_tokens(trimmed);
   if !protected.has_translatable {
      return Err("No translatable text found.".to_owned());
   }

   let base_target = explicit_target_lang
      .map(str::trim)
      .filter(|s| !s.is_empty())
      .unwrap_or_else(|| {
         if options.target_lang.trim().is_empty() {
            "Russian"
         } else {
            options.target_lang.trim()
         }
      });

   let target_lang = if !disable_two_way
      && options.smart_two_way
      && is_already_in_target_script(trimmed, base_target)
   {
      let sec = options.secondary_lang.trim();
      if sec.is_empty() || sec.eq_ignore_ascii_case(base_target) {
         base_target
      } else {
         sec
      }
   } else {
      base_target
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
      mode,
   });

   let cache_key = build_translation_cache_key(
      target_lang,
      options.custom_prompt.trim(),
      &glossary_block,
      &built.context_block,
      trimmed,
   );

   if !bypass_cache {
      if let Some(hit) = STATE.with_borrow_mut(|s| s.cache.get(&cache_key)) {
         return Ok(TranslationResult {
            translated:  hit.translated,
            used_model:  hit.used_model,
            target_lang: hit.target_lang,
            latency_ms:  0,
            cached:      true,
         });
      }
   }

   let attempts = get_available_attempts(options).await?;
   let mut last_error = String::from("All Gemini models failed.");

   for attempt in &attempts {
      match call_generate_content(options, attempt, &built.prompt, None).await {
         Ok((raw_translated, latency_ms)) => {
            let restored = restore_discord_tokens(&raw_translated, &protected.tokens);
            let final_text = restored.trim().to_owned();
            if final_text.is_empty() {
               last_error = "Empty translation returned.".to_owned();
               continue;
            }
            STATE.with_borrow_mut(|state| {
               state.cache.insert(
                  cache_key.clone(),
                  CachedTranslation {
                     translated:  final_text.clone(),
                     used_model:  attempt.model.short_id.clone(),
                     target_lang: target_lang.to_owned(),
                  },
               );
               state.persist_cache();
            });
            return Ok(TranslationResult {
               translated:  final_text,
               used_model:  attempt.model.short_id.clone(),
               target_lang: target_lang.to_owned(),
               latency_ms,
               cached:      false,
            });
         },
         Err((detail, _retryable)) => {
            last_error = format!("{}: {detail}", attempt.model.short_id);
         },
      }
   }

   Err(last_error)
}

pub async fn translate_batch(
   items: &[(u64, String)],
   options: &PluginOptions,
   target_lang: &str,
) -> Result<HashMap<u64, TranslationResult>, String> {
   let mut results: HashMap<u64, TranslationResult> = HashMap::new();
   let mut pending: Vec<PreparedBatchItem> = Vec::new();

   for (id, raw_text) in items {
      let trimmed = raw_text.trim();
      if trimmed.is_empty() || is_already_in_target_script(trimmed, target_lang) {
         continue;
      }
      let protected = protect_discord_tokens(trimmed);
      if !protected.has_translatable {
         continue;
      }
      let glossary_block = build_glossary_rules(&options.glossary, trimmed);
      let cache_key = build_translation_cache_key(
         target_lang,
         options.custom_prompt.trim(),
         &glossary_block,
         "",
         trimmed,
      );
      if let Some(hit) = STATE.with_borrow_mut(|s| s.cache.get(&cache_key)) {
         results.insert(
            *id,
            TranslationResult {
               translated:  hit.translated,
               used_model:  hit.used_model,
               target_lang: hit.target_lang,
               latency_ms:  0,
               cached:      true,
            },
         );
         continue;
      }
      pending.push(PreparedBatchItem {
         id:        id.to_string(),
         text:      trimmed.to_owned(),
         cache_key,
         masked:    protected.masked,
         tokens:    protected.tokens,
      });
   }

   if pending.is_empty() {
      return Ok(results);
   }

   let chunks = chunk_batch_items(&pending, BATCH_MAX_ITEMS, BATCH_MAX_CHARS);
   for chunk in chunks {
      let attempts = get_available_attempts(options).await?;
      let prompt = build_batch_translation_prompt(
         &options.custom_prompt,
         target_lang,
         &chunk,
         &options.glossary,
      );

      let mut chunk_parsed: Option<(HashMap<String, String>, String, u64)> = None;
      for attempt in &attempts {
         if let Ok((raw, latency)) =
            call_generate_content(options, attempt, &prompt, Some("application/json")).await
         {
            if let Some(parsed) = parse_batch_json(&raw) {
               chunk_parsed = Some((parsed, attempt.model.short_id.clone(), latency));
               break;
            }
         }
      }

      if let Some((parsed, model_id, latency)) = chunk_parsed {
         STATE.with_borrow_mut(|state| {
            for (i, item) in chunk.iter().enumerate() {
               if let Some(raw_tr) = parsed.get(&i.to_string()) {
                  let restored = restore_discord_tokens(raw_tr, &item.tokens);
                  let final_text = restored.trim().to_owned();
                  if !final_text.is_empty() {
                     state.cache.insert(
                        item.cache_key.clone(),
                        CachedTranslation {
                           translated:  final_text.clone(),
                           used_model:  model_id.clone(),
                           target_lang: target_lang.to_owned(),
                        },
                     );
                     if let Ok(mid) = item.id.parse::<u64>() {
                        results.insert(
                           mid,
                           TranslationResult {
                              translated:  final_text,
                              used_model:  model_id.clone(),
                              target_lang: target_lang.to_owned(),
                              latency_ms:  latency,
                              cached:      false,
                           },
                        );
                     }
                  }
               }
            }
            state.persist_cache();
         });
      }
   }

   Ok(results)
}

pub async fn run_speed_test(options: &PluginOptions) -> Result<TranslationResult, String> {
   let target = if options.target_lang.trim().is_empty() {
      "Russian"
   } else {
      options.target_lang.trim()
   };
   translate_text(
      SPEED_TEST_SAMPLE,
      options,
      Some(target),
      true,
      &[],
      None,
      TranslationDirection::Incoming,
      true,
   )
   .await
}

#[must_use]
pub fn active_top_model_label(options: &PluginOptions) -> String {
   STATE.with_borrow(|state| {
      if state.models.is_empty() {
         return "not fetched yet".to_owned();
      }
      let ordered = apply_preferred_model(&state.models, &options.preferred_model);
      let disabled = options.disabled_model_set();
      ordered
         .into_iter()
         .find(|m| !disabled.contains(&m.short_id))
         .map_or_else(|| "all disabled".to_owned(), |m| m.short_id)
   })
}
