//! Pure-Rust Gemini Translate core library (zero external dependencies).
//!
//! Shared between native unit tests and the cross-platform Sunbird WASM plugin
//! for Discord Phoenix (iOS, Android, Windows, macOS, Linux).

pub mod cache;
pub mod context;
pub mod json_util;
pub mod models;
pub mod prompt;
pub mod quota;
pub mod text_guard;

use crate::json_util::{JsonValue, json_str, parse_json};
use crate::models::{ModelInfo, RawModel, ThinkingConfig, filter_raw_gemini_models};
use crate::quota::extract_retry_after_ms;
use crate::text_guard::{has_translatable_text, is_english};

pub const DEFAULT_API_BASE: &str = "https://generativelanguage.googleapis.com/v1beta";
pub const INCOMING_LANG: &str = "Russian";
pub const OUTGOING_LANG: &str = "English";
pub const MIN_HISTORY_LIMIT: usize = 10;
pub const DEFAULT_HISTORY_LIMIT: usize = 30;
pub const MAX_HISTORY_LIMIT: usize = 50;
pub const HISTORY_LIMIT_STEP: usize = 5;

/// Clamps chat history translation depth to `10..=50` snapped to `5`-message steps.
#[must_use]
pub fn clamp_history_limit(raw: usize) -> usize {
   let clamped = raw.clamp(MIN_HISTORY_LIMIT, MAX_HISTORY_LIMIT);
   let offset = clamped - MIN_HISTORY_LIMIT;
   let snapped = ((offset + HISTORY_LIMIT_STEP / 2) / HISTORY_LIMIT_STEP) * HISTORY_LIMIT_STEP;
   (MIN_HISTORY_LIMIT + snapped).min(MAX_HISTORY_LIMIT)
}

/// Collapses newlines and extra whitespace and truncates cleanly to `max_chars` characters.
#[must_use]
pub fn truncate_preview(raw: &str, max_chars: usize) -> String {
   if max_chars == 0 {
      return String::new();
   }
   let compact: String = raw.split_whitespace().collect::<Vec<_>>().join(" ");
   let mut chars = compact.chars();
   let head: String = chars.by_ref().take(max_chars).collect();
   if chars.next().is_some() {
      format!("{head}…")
   } else {
      head
   }
}

#[must_use]
pub fn normalize_api_base(raw: &str) -> String {
   let trimmed = raw.trim().trim_end_matches('/');
   if trimmed.is_empty() {
      DEFAULT_API_BASE.to_owned()
   } else {
      trimmed.to_owned()
   }
}

#[must_use]
pub fn url_encode(value: &str) -> String {
   let mut out = String::with_capacity(value.len());
   for byte in value.as_bytes() {
      match *byte {
         b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
            out.push(*byte as char);
         },
         _ => out.push_str(&format!("%{byte:02X}")),
      }
   }
   out
}

#[must_use]
pub fn build_models_url(api_base: &str, page_token: Option<&str>) -> String {
   let base = normalize_api_base(api_base);
   match page_token.filter(|t| !t.is_empty()) {
      Some(token) => format!("{base}/models?pageSize=200&pageToken={}", url_encode(token)),
      None => format!("{base}/models?pageSize=200"),
   }
}

#[must_use]
pub fn build_generate_content_url(api_base: &str, short_id: &str) -> String {
   let base = normalize_api_base(api_base);
   format!("{base}/models/{}:generateContent", url_encode(short_id))
}

#[must_use]
pub fn build_generate_content_body(prompt: &str, thinking: Option<ThinkingConfig>) -> String {
   let mut gen_cfg = String::from(r#"{"temperature":0.2"#);
   if let Some(cfg) = thinking {
      gen_cfg.push_str(r#","thinkingConfig":"#);
      gen_cfg.push_str(cfg.to_json_fragment());
   }
   gen_cfg.push('}');

   format!(
      r#"{{"contents":[{{"parts":[{{"text":{}}}]}}],"generationConfig":{gen_cfg}}}"#,
      json_str(prompt)
   )
}

/// Decides whether an outgoing message should be auto-translated into English.
#[must_use]
pub fn should_translate_outgoing(raw_content: &str) -> bool {
   let trimmed = raw_content.trim();
   if trimmed.is_empty() || trimmed.starts_with('/') {
      return false;
   }
   has_translatable_text(trimmed) && !is_english(trimmed)
}

#[must_use]
pub fn parse_models_page(body: &str) -> Option<(Vec<RawModel>, Option<String>)> {
   let val = parse_json(body)?;
   let next_token = val
      .get("nextPageToken")
      .and_then(JsonValue::as_str)
      .map(str::to_owned);
   let mut out = Vec::new();
   if let Some(arr) = val.get("models").and_then(JsonValue::as_array) {
      for item in arr {
         let name = item
            .get("name")
            .and_then(JsonValue::as_str)
            .unwrap_or_default()
            .to_owned();
         let display_name = item
            .get("displayName")
            .and_then(JsonValue::as_str)
            .unwrap_or_default()
            .to_owned();
         let methods = item
            .get("supportedGenerationMethods")
            .and_then(JsonValue::as_array)
            .map(|list| {
               list.iter()
                  .filter_map(JsonValue::as_str)
                  .map(str::to_owned)
                  .collect()
            })
            .unwrap_or_default();
         out.push(RawModel {
            name,
            display_name,
            supported_generation_methods: methods,
         });
      }
   }
   Some((out, next_token))
}

#[must_use]
pub fn extract_gemini_response_text(body: &str) -> Option<String> {
   let val = parse_json(body)?;
   let parts = val
      .get("candidates")?
      .as_array()?
      .first()?
      .get("content")?
      .get("parts")?
      .as_array()?;

   let mut out = String::new();
   for part in parts {
      if part.get("thought").and_then(JsonValue::as_bool) == Some(true) {
         continue;
      }
      if let Some(text) = part.get("text").and_then(JsonValue::as_str) {
         out.push_str(text);
      }
   }
   let trimmed = out.trim();
   (!trimmed.is_empty()).then(|| trimmed.to_owned())
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParsedApiError {
   pub status:          u16,
   pub detail:          String,
   pub is_no_quota:     bool,
   pub is_daily_limit:  bool,
   pub is_rate_limited: bool,
   pub is_overloaded:   bool,
   pub is_invalid_key:  bool,
   pub is_config_error: bool,
   pub retry_after_ms:  Option<u64>,
}

#[must_use]
pub fn classify_gemini_error(status: u16, body: &str) -> ParsedApiError {
   let mut message = body.trim().to_owned();
   let mut delays = Vec::new();
   let mut quota_ids = Vec::new();

   if let Some(val) = parse_json(body)
      && let Some(err) = val.get("error")
   {
      if let Some(m) = err.get("message").and_then(JsonValue::as_str) {
         message = m.to_owned();
      }
      if let Some(details) = err.get("details").and_then(JsonValue::as_array) {
         for d in details {
            if let Some(rd) = d.get("retryDelay").and_then(JsonValue::as_str) {
               delays.push(rd.to_owned());
            }
            if let Some(violations) = d.get("violations").and_then(JsonValue::as_array) {
               for v in violations {
                  if let Some(qid) = v.get("quotaId").and_then(JsonValue::as_str) {
                     quota_ids.push(qid.to_ascii_lowercase());
                  }
                  if let Some(qval) = v.get("quotaValue").and_then(JsonValue::as_str)
                     && qval == "0"
                  {
                     quota_ids.push("limit:0".to_owned());
                  }
               }
            }
         }
      }
   }

   let lower = message.to_ascii_lowercase();
   let is_invalid_key = status == 401
      || status == 403
      || lower.contains("api key not valid")
      || lower.contains("api_key_invalid")
      || lower.contains("permission denied");

   let is_no_quota = lower.contains("limit: 0")
      || lower.contains("limit:0")
      || quota_ids.iter().any(|q| q == "limit:0")
      || (lower.contains("free_tier") && lower.contains("limit: 0"));

   let is_daily_limit = !is_no_quota
      && (lower.contains("perday")
         || lower.contains("per day")
         || lower.contains("rpd")
         || quota_ids
            .iter()
            .any(|q| q.contains("perday") || q.contains("daily")));

   let is_overloaded = status == 503
      || status == 500
      || lower.contains("overloaded")
      || lower.contains("unavailable");

   let is_rate_limited = status == 429
      || lower.contains("resource_exhausted")
      || lower.contains("quota")
      || lower.contains("rate limit");

   let is_config_error = status == 400
      && lower.contains("thinking")
      && (lower.contains("budget")
         || lower.contains("level")
         || lower.contains("config")
         || lower.contains("not supported")
         || lower.contains("invalid"));

   let retry_after_ms = extract_retry_after_ms(&delays, &message);

   let detail = if message.len() > 160 {
      let short: String = message.chars().take(160).collect();
      format!("HTTP {status}: {short}…")
   } else if message.is_empty() {
      format!("HTTP {status}")
   } else {
      format!("HTTP {status}: {message}")
   };

   ParsedApiError {
      status,
      detail,
      is_no_quota,
      is_daily_limit,
      is_rate_limited,
      is_overloaded,
      is_invalid_key,
      is_config_error,
      retry_after_ms,
   }
}

/// Serializes cached model list into JSON for `storage`.
#[must_use]
pub fn serialize_models_cache(models: &[ModelInfo]) -> String {
   JsonValue::Array(
      models
         .iter()
         .map(|m| {
            JsonValue::Array(vec![
               JsonValue::Str(m.name.clone()),
               JsonValue::Str(m.short_id.clone()),
               JsonValue::Str(m.display_name.clone()),
            ])
         })
         .collect(),
   )
   .to_json_string()
}

#[must_use]
pub fn deserialize_models_cache(raw: &str) -> Vec<ModelInfo> {
   let Some(JsonValue::Array(items)) = parse_json(raw) else {
      return Vec::new();
   };
   let raw_models: Vec<RawModel> = items
      .iter()
      .filter_map(|item| {
         let arr = item.as_array()?;
         if arr.len() < 3 {
            return None;
         }
         Some(RawModel {
            name:                         arr[0].as_str()?.to_owned(),
            display_name:                 arr[2].as_str()?.to_owned(),
            supported_generation_methods: vec!["generateContent".to_owned()],
         })
      })
      .collect();
   filter_raw_gemini_models(&raw_models)
}

/// Parses a semver triplet like `"2.3.0"` or `"v2.3.0-beta"`.
#[must_use]
pub fn parse_semver(raw: &str) -> Option<(u64, u64, u64)> {
   let trimmed = raw.trim().trim_start_matches(['v', 'V']);
   let core = trimmed.split(['-', '+']).next()?;
   let mut parts = core.split('.');
   let major = parts.next()?.parse::<u64>().ok()?;
   let minor = parts.next().unwrap_or("0").parse::<u64>().ok()?;
   let patch = parts.next().unwrap_or("0").parse::<u64>().ok()?;
   Some((major, minor, patch))
}

/// Returns true when `latest` is strictly newer than `current`.
#[must_use]
pub fn is_newer_version(current: &str, latest: &str) -> bool {
   match (parse_semver(current), parse_semver(latest)) {
      (Some(cur), Some(lat)) => lat > cur,
      _ => false,
   }
}

/// Extracts `tag_name` from a GitHub Releases `/releases/latest` JSON payload.
#[must_use]
pub fn parse_latest_release_tag(body: &str) -> Option<String> {
   let root = parse_json(body)?;
   let tag = root.get("tag_name")?.as_str()?.trim();
   if tag.is_empty() {
      None
   } else {
      Some(tag.to_owned())
   }
}

/// Builds a Sunbird iOS `From a URL`-compatible raw GitHub link pinned to a release tag.
#[must_use]
pub fn build_release_wasm_url(owner_repo: &str, tag: &str) -> String {
   format!(
      "https://raw.githubusercontent.com/{}/{}/dist/gemini-translate.wasm",
      owner_repo.trim_matches('/'),
      tag.trim()
   )
}

#[cfg(test)]
mod tests {
   use super::*;

   #[test]
   fn extracts_non_thought_parts_from_gemini_response() {
      let body = r#"{"candidates":[{"content":{"parts":[{"thought":true,"text":"hmm"},{"text":"Привет, мир!"}]}}]}"#;
      assert_eq!(
         extract_gemini_response_text(body).as_deref(),
         Some("Привет, мир!")
      );
   }

   #[test]
   fn classifies_rate_limit_daily_and_config_errors() {
      let err = classify_gemini_error(
         429,
         r#"{"error":{"message":"Quota exceeded for GenerateRequestsPerDayPerProject. Please retry in 12.5s","details":[{"retryDelay":"15s"}]}}"#,
      );
      assert!(err.is_rate_limited);
      assert!(err.is_daily_limit);
      assert_eq!(err.retry_after_ms, Some(15_000));

      let cfg = classify_gemini_error(
         400,
         r#"{"error":{"message":"Invalid value at 'generation_config.thinking_config.thinking_budget'"}}"#,
      );
      assert!(cfg.is_config_error);
   }

   #[test]
   fn decides_outgoing_translation_into_english() {
      assert!(should_translate_outgoing("Привет, как дела?"));
      assert!(!should_translate_outgoing(
         "This is what you have for the chat"
      ));
      assert!(!should_translate_outgoing("/help"));
      assert!(!should_translate_outgoing("https://discord.com"));
   }

   #[test]
   fn builds_valid_generate_content_json_body() {
      let body =
         build_generate_content_body("Hello \"world\"\nline2", Some(ThinkingConfig::Budget(0)));
      let parsed = parse_json(&body).expect("body must be valid JSON");
      assert_eq!(
         parsed
            .get("generationConfig")
            .and_then(|g| g.get("thinkingConfig"))
            .and_then(|t| t.get("thinkingBudget"))
            .and_then(JsonValue::as_u64),
         Some(0)
      );
   }

   #[test]
   fn compares_semver_and_parses_github_release() {
      assert!(is_newer_version("2.2.0", "v2.3.0"));
      assert!(is_newer_version("2.2.0", "v3.0.0"));
      assert!(!is_newer_version("2.3.0", "v2.3.0"));
      assert!(!is_newer_version("2.3.0", "v2.2.9"));

      let tag = parse_latest_release_tag(r#"{"tag_name":"v2.3.0","name":"v2.3.0"}"#);
      assert_eq!(tag.as_deref(), Some("v2.3.0"));
      assert_eq!(
         build_release_wasm_url("ayanamisuicide/23", "v2.3.0"),
         "https://raw.githubusercontent.com/ayanamisuicide/23/v2.3.0/dist/gemini-translate.wasm"
      );
   }

   #[test]
   fn clamps_history_limit_and_truncates_previews() {
      assert_eq!(clamp_history_limit(0), 10);
      assert_eq!(clamp_history_limit(12), 10);
      assert_eq!(clamp_history_limit(13), 15);
      assert_eq!(clamp_history_limit(30), 30);
      assert_eq!(clamp_history_limit(48), 50);
      assert_eq!(clamp_history_limit(200), 50);

      assert_eq!(truncate_preview("  Привет\n\tмир  ", 20), "Привет мир");
      assert_eq!(truncate_preview("Привет мир", 6), "Привет…");
      assert_eq!(truncate_preview("abc", 0), "");
   }
}
