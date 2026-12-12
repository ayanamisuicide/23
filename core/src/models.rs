//! Gemini API key parsing, model filtering, family tiering, ranking, pinning,
//! and fast-mode thinking configuration.

use std::collections::HashSet;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ModelTier {
   Ultra,
   Pro,
   Thinking,
   Flash,
   Lite,
   Gemma,
   Nano,
   Other,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ModelInfo {
   pub name:         String,
   pub short_id:     String,
   pub display_name: String,
   pub tier:         ModelTier,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RawModel {
   pub name:                         String,
   pub display_name:                 String,
   pub supported_generation_methods: Vec<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ThinkingConfig {
   Budget(u32),
   LevelMinimal,
}

impl ThinkingConfig {
   #[must_use]
   pub fn to_json_fragment(self) -> &'static str {
      match self {
         Self::Budget(0) => r#"{"thinkingBudget":0}"#,
         Self::Budget(128) => r#"{"thinkingBudget":128}"#,
         Self::Budget(_) => r#"{"thinkingBudget":0}"#,
         Self::LevelMinimal => r#"{"thinkingLevel":"MINIMAL"}"#,
      }
   }

   #[must_use]
   pub fn alternative(self) -> Self {
      match self {
         Self::Budget(_) => Self::LevelMinimal,
         Self::LevelMinimal => Self::Budget(0),
      }
   }
}

const EXCLUDED_TOKENS: &[&str] = &[
   "tts",
   "image",
   "imagen",
   "veo",
   "lyria",
   "embedding",
   "aqa",
   "robotics",
   "transcribe",
   "audio",
   "live",
   "computer-use",
   "deep-research",
   "hydrogen",
   "thinking",
];

#[must_use]
pub fn clean_api_key(raw: &str) -> String {
   raw.trim()
      .trim_matches(|c| matches!(c, '"' | '\''))
      .to_owned()
}

#[must_use]
pub fn parse_api_keys(primary: &str, extra: &str) -> Vec<String> {
   let mut seen = HashSet::new();
   let mut keys = Vec::new();
   for source in [primary, extra] {
      if source.is_empty() {
         continue;
      }
      for part in source.split(['\r', '\n', ',', ';']) {
         let cleaned = clean_api_key(part);
         if !cleaned.is_empty() && seen.insert(cleaned.clone()) {
            keys.push(cleaned);
         }
      }
   }
   keys
}

fn contains_hyphen_token(id: &str, token: &str) -> bool {
   if let Some(idx) = id.find(token) {
      let before_ok = idx == 0 || id.as_bytes()[idx - 1] == b'-';
      let after = idx + token.len();
      let after_ok = after == id.len() || id.as_bytes()[after] == b'-';
      if before_ok && after_ok {
         return true;
      }
   }
   // Check all occurrences in case the first match wasn't on a hyphen boundary.
   let mut offset = 0;
   while let Some(rel) = id[offset..].find(token) {
      let idx = offset + rel;
      let before_ok = idx == 0 || id.as_bytes()[idx - 1] == b'-';
      let after = idx + token.len();
      let after_ok = after == id.len() || id.as_bytes()[after] == b'-';
      if before_ok && after_ok {
         return true;
      }
      offset = idx + 1;
   }
   false
}

#[must_use]
pub fn is_text_chat_model(short_id: &str) -> bool {
   let id = short_id.to_lowercase();
   if !id.starts_with("gemini-") && !id.starts_with("gemma-") {
      return false;
   }
   !EXCLUDED_TOKENS
      .iter()
      .any(|token| contains_hyphen_token(&id, token))
}

#[must_use]
pub fn get_model_tier(short_id: &str) -> ModelTier {
   let id = short_id.to_lowercase();
   if id.starts_with("gemma-") {
      return ModelTier::Gemma;
   }
   if id.contains("ultra") {
      return ModelTier::Ultra;
   }
   if id.contains("pro") {
      return ModelTier::Pro;
   }
   if id.contains("thinking") {
      return ModelTier::Thinking;
   }
   if id.contains("flash-lite") || id.contains("flash-8b") || id.contains("-lite") {
      return ModelTier::Lite;
   }
   if id.contains("flash") {
      return ModelTier::Flash;
   }
   if id.contains("nano")
      || id
         .split(['-', '_'])
         .any(|seg| seg == "mini")
   {
      return ModelTier::Nano;
   }
   ModelTier::Other
}

#[must_use]
pub fn extract_version(short_id: &str) -> Option<f64> {
   let lower = short_id.to_lowercase();
   let rest = lower
      .strip_prefix("gemini-")
      .or_else(|| lower.strip_prefix("gemma-"))?;
   let bytes = rest.as_bytes();
   let mut i = 0;
   while i < bytes.len() && bytes[i].is_ascii_digit() {
      i += 1;
   }
   if i == 0 {
      return None;
   }
   let major = &rest[..i];
   let minor = if bytes.get(i) == Some(&b'.') {
      let start = i + 1;
      let mut j = start;
      while j < bytes.len() && bytes[j].is_ascii_digit() {
         j += 1;
      }
      if j > start { &rest[start..j] } else { "0" }
   } else {
      "0"
   };
   format!("{major}.{minor}").parse::<f64>().ok()
}

fn strip_dated_preview_suffix(lower: &str) -> Option<&str> {
   // Matches -(preview|exp)-\d{2}-\d{2,4}$
   for marker in ["-preview-", "-exp-"] {
      if let Some(pos) = lower.rfind(marker) {
         let tail = &lower[pos + marker.len()..];
         if let Some((a, b)) = tail.split_once('-')
            && a.len() == 2
               && a.bytes().all(|c| c.is_ascii_digit())
               && (2..=4).contains(&b.len())
               && b.bytes().all(|c| c.is_ascii_digit())
            {
               return Some(&lower[..pos]);
            }
      }
   }
   None
}

fn is_dated_suffix(lower: &str) -> bool {
   let parts: Vec<&str> = lower.split('-').collect();
   if let Some(&last) = parts.last() {
      if last.len() == 3 && last.bytes().all(|c| c.is_ascii_digit()) {
         return true;
      }
      if parts.len() >= 2 {
         let prev = parts[parts.len() - 2];
         if prev.len() == 2
            && prev.bytes().all(|c| c.is_ascii_digit())
            && (last.len() == 2 || last.len() == 4)
            && last.bytes().all(|c| c.is_ascii_digit())
         {
            return true;
         }
      }
   }
   false
}

/// Fast chat translation order: Flash (latest + newest) > Flash-Lite > Pro > Gemma.
#[must_use]
pub fn get_model_rank(short_id: &str) -> i64 {
   let lower = short_id.to_lowercase();

   if lower == "gemini-flash-latest" {
      return 65_000;
   }
   if lower == "gemini-flash-lite-latest" {
      return 55_000;
   }
   if lower == "gemini-pro-latest" {
      return 35_000;
   }

   let is_preview = contains_hyphen_token(&lower, "preview")
      || contains_hyphen_token(&lower, "exp")
      || contains_hyphen_token(&lower, "experimental");
   let is_latest_alias = lower.ends_with("-latest");
   let is_dated = is_dated_suffix(&lower);
   let stability_bonus =
      (if is_preview { -8 } else { 0 }) + (if is_dated { -4 } else { 0 }) + (if is_latest_alias { -2 } else { 0 });

   if lower.starts_with("gemini-") {
      let version = extract_version(&lower).unwrap_or(0.0);
      let ver_score = (version * 100.0).round() as i64;
      let is_lite = contains_hyphen_token(&lower, "lite") || lower.contains("flash-8b");
      let is_flash = contains_hyphen_token(&lower, "flash");
      let is_pro = contains_hyphen_token(&lower, "pro") || contains_hyphen_token(&lower, "ultra");

      if is_flash && !is_lite {
         return 60_000 + ver_score + stability_bonus;
      }
      if is_lite {
         return 50_000 + ver_score + stability_bonus;
      }
      if is_pro || version >= 4.0 {
         let tier_bonus = if lower.contains("ultra")
            || lower.contains("argon")
            || lower.contains("carbon")
            || lower.contains("neon")
         {
            30
         } else if is_pro {
            20
         } else {
            10
         };
         return 30_000 + ver_score + tier_bonus + stability_bonus;
      }
      return 25_000 + ver_score + stability_bonus;
   }

   if lower.starts_with("gemma-") {
      let version = extract_version(&lower).unwrap_or(0.0);
      let ver_score = (version * 1000.0).round() as i64;
      let params = lower
         .split('-')
         .find_map(|seg| seg.strip_suffix('b')?.parse::<i64>().ok())
         .unwrap_or(0);
      return 10_000 + ver_score + params + stability_bonus;
   }

   1_000 + stability_bonus
}

#[must_use]
pub fn rank_models(models: &[ModelInfo]) -> Vec<ModelInfo> {
   let mut seen = HashSet::new();
   let mut unique = Vec::new();

   for model in models {
      let short_id = model
         .short_id
         .trim()
         .trim_start_matches("models/")
         .to_owned();
      if short_id.is_empty() || !seen.insert(short_id.clone()) || !is_text_chat_model(&short_id) {
         continue;
      }
      let tier = get_model_tier(&short_id);
      unique.push(ModelInfo {
         name:         if model.name.is_empty() {
            format!("models/{short_id}")
         } else {
            model.name.clone()
         },
         display_name: if model.display_name.is_empty() {
            short_id.clone()
         } else {
            model.display_name.clone()
         },
         short_id,
         tier,
      });
   }

   let stable_set: HashSet<String> = unique
      .iter()
      .filter(|m| strip_dated_preview_suffix(&m.short_id.to_lowercase()).is_none())
      .map(|m| m.short_id.to_lowercase())
      .collect();

   let mut pruned: Vec<ModelInfo> = unique
      .into_iter()
      .filter(|m| {
         let lower = m.short_id.to_lowercase();
         match strip_dated_preview_suffix(&lower) {
            Some(base) => !stable_set.contains(base),
            None => true,
         }
      })
      .collect();

   pruned.sort_by(|a, b| {
      get_model_rank(&b.short_id)
         .cmp(&get_model_rank(&a.short_id))
         .then_with(|| b.short_id.cmp(&a.short_id))
   });

   pruned
}

#[must_use]
pub fn filter_raw_gemini_models(raw_models: &[RawModel]) -> Vec<ModelInfo> {
   let mapped: Vec<ModelInfo> = raw_models
      .iter()
      .filter(|m| {
         m.supported_generation_methods
            .iter()
            .any(|method| method == "generateContent")
      })
      .map(|m| {
         let short_id = m
            .name
            .strip_prefix("models/")
            .unwrap_or(&m.name)
            .to_owned();
         let display_name = if m.display_name.is_empty() {
            short_id.clone()
         } else {
            m.display_name.clone()
         };
         let tier = get_model_tier(&short_id);
         ModelInfo {
            name: m.name.clone(),
            short_id,
            display_name,
            tier,
         }
      })
      .collect();

   rank_models(&mapped)
}

#[must_use]
pub fn apply_preferred_model(models: &[ModelInfo], preferred_model: &str) -> Vec<ModelInfo> {
   let target = preferred_model.trim().trim_start_matches("models/");
   if target.is_empty() || models.len() <= 1 {
      return models.to_vec();
   }
   let Some(idx) = models.iter().position(|m| m.short_id == target) else {
      return models.to_vec();
   };
   if idx == 0 {
      return models.to_vec();
   }
   let mut out = Vec::with_capacity(models.len());
   out.push(models[idx].clone());
   out.extend_from_slice(&models[..idx]);
   out.extend_from_slice(&models[idx + 1..]);
   out
}

#[must_use]
pub fn build_thinking_config(short_id: &str, fast_mode: bool) -> Option<ThinkingConfig> {
   if !fast_mode {
      return None;
   }
   let id = short_id.to_lowercase();
   if id.starts_with("gemma-") {
      return None;
   }
   if id == "gemini-flash-latest" || id == "gemini-flash-lite-latest" {
      return Some(ThinkingConfig::Budget(0));
   }
   let version = extract_version(&id)?;
   if version >= 3.0 {
      return Some(ThinkingConfig::LevelMinimal);
   }
   if version >= 2.5 {
      if id.contains("pro") {
         return Some(ThinkingConfig::Budget(128));
      }
      if id.contains("flash") {
         return Some(ThinkingConfig::Budget(0));
      }
   }
   None
}

#[cfg(test)]
mod tests {
   use super::*;

   #[test]
   fn parses_and_deduplicates_api_keys() {
      let keys = parse_api_keys("  \"AIzaKey1\" ", "AIzaKey2,\n'AIzaKey1'; AIzaKey3");
      assert_eq!(keys, vec!["AIzaKey1", "AIzaKey2", "AIzaKey3"]);
   }

   #[test]
   fn ranks_flash_above_lite_pro_and_gemma_and_prunes_dated_previews() {
      let raw = vec![
         RawModel {
            name:                         "models/gemma-3-27b-it".into(),
            display_name:                 "Gemma 3 27B".into(),
            supported_generation_methods: vec!["generateContent".into()],
         },
         RawModel {
            name:                         "models/gemini-2.5-flash".into(),
            display_name:                 "Gemini 2.5 Flash".into(),
            supported_generation_methods: vec!["generateContent".into()],
         },
         RawModel {
            name:                         "models/gemini-2.5-flash-preview-05-20".into(),
            display_name:                 "Preview".into(),
            supported_generation_methods: vec!["generateContent".into()],
         },
         RawModel {
            name:                         "models/gemini-2.5-flash-lite".into(),
            display_name:                 "Gemini 2.5 Flash-Lite".into(),
            supported_generation_methods: vec!["generateContent".into()],
         },
         RawModel {
            name:                         "models/gemini-2.5-pro".into(),
            display_name:                 "Gemini 2.5 Pro".into(),
            supported_generation_methods: vec!["generateContent".into()],
         },
         RawModel {
            name:                         "models/gemini-2.5-flash-tts".into(),
            display_name:                 "TTS".into(),
            supported_generation_methods: vec!["generateContent".into()],
         },
      ];

      let ranked = filter_raw_gemini_models(&raw);
      let ids: Vec<&str> = ranked.iter().map(|m| m.short_id.as_str()).collect();
      assert_eq!(
         ids,
         vec![
            "gemini-2.5-flash",
            "gemini-2.5-flash-lite",
            "gemini-2.5-pro",
            "gemma-3-27b-it",
         ]
      );

      let pinned = apply_preferred_model(&ranked, "models/gemini-2.5-pro");
      assert_eq!(pinned[0].short_id, "gemini-2.5-pro");
   }

   #[test]
   fn builds_thinking_configs_by_family() {
      assert_eq!(
         build_thinking_config("gemini-3.0-flash", true),
         Some(ThinkingConfig::LevelMinimal)
      );
      assert_eq!(
         build_thinking_config("gemini-2.5-flash", true),
         Some(ThinkingConfig::Budget(0))
      );
      assert_eq!(
         build_thinking_config("gemini-2.5-pro", true),
         Some(ThinkingConfig::Budget(128))
      );
      assert_eq!(build_thinking_config("gemma-3-27b-it", true), None);
      assert_eq!(build_thinking_config("gemini-2.5-flash", false), None);
   }
}
