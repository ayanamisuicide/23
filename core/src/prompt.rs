//! Prompt construction, glossary matching, batch chunking, and robust JSON response parsing.

use std::collections::HashMap;

use crate::json_util::{JsonValue, parse_json};

pub const BATCH_MAX_ITEMS: usize = 20;
pub const BATCH_MAX_CHARS: usize = 4500;
pub const MAX_PROMPT_CONTEXT_LINES: usize = 7;

pub const DEFAULT_CUSTOM_PROMPT: &str = "Translate the message accurately preserving tone, slang, and formatting. Return ONLY the translated text without quotes or explanations.";

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TranslationDirection {
   Incoming,
   Outgoing,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PreparedBatchItem {
   pub id:        String,
   pub text:      String,
   pub cache_key: String,
   pub masked:    String,
   pub tokens:    Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SinglePrompt {
   pub prompt:        String,
   pub context_block: String,
}

#[must_use]
pub fn build_glossary_rules(raw_glossary: &str, text: &str) -> String {
   let raw = raw_glossary.trim();
   if raw.is_empty() {
      return String::new();
   }

   let text_lower = text.to_lowercase();
   let mut rules = Vec::new();

   for entry in raw.split(['\n', ';']).map(str::trim).filter(|s| !s.is_empty()) {
      let mapping = entry
         .split_once("=>")
         .or_else(|| entry.split_once("->"))
         .or_else(|| entry.split_once('='));

      if let Some((src_raw, dst_raw)) = mapping {
         let source = src_raw.trim();
         let target = dst_raw.trim();
         if !source.is_empty() && !target.is_empty() && text_lower.contains(&source.to_lowercase()) {
            rules.push(format!("- Translate \"{source}\" as \"{target}\""));
         }
      } else if text_lower.contains(&entry.to_lowercase()) {
         rules.push(format!("- Keep \"{entry}\" untranslated"));
      }

      if rules.len() >= 12 {
         break;
      }
   }

   if rules.is_empty() {
      String::new()
   } else {
      format!("\nGlossary rules:\n{}", rules.join("\n"))
   }
}

#[must_use]
pub fn build_translation_cache_key(
   target_lang: &str,
   custom_prompt: &str,
   glossary_block: &str,
   context_block: &str,
   text: &str,
) -> String {
   format!("{target_lang}\0{custom_prompt}\0{glossary_block}\0{context_block}\0{text}")
}

#[derive(Debug, Clone, Copy)]
pub struct SinglePromptInput<'a> {
   pub custom_prompt:    &'a str,
   pub target_lang:      &'a str,
   pub masked:           &'a str,
   pub has_placeholders: bool,
   pub glossary_block:   &'a str,
   pub context_lines:    &'a [String],
   pub reply_context:    Option<&'a str>,
   pub mode:             TranslationDirection,
}

#[must_use]
pub fn build_single_translation_prompt(input: &SinglePromptInput<'_>) -> SinglePrompt {
   let slice_start = input.context_lines.len().saturating_sub(MAX_PROMPT_CONTEXT_LINES);
   let lines = &input.context_lines[slice_start..];
   let reply = input.reply_context.map(str::trim).filter(|s| !s.is_empty());
   let has_dialogue_context = !lines.is_empty() || reply.is_some();

   let mut raw_context_block = String::new();

   if !lines.is_empty() {
      let header = match input.mode {
         TranslationDirection::Outgoing => {
            "Recent dialogue messages in chronological order (CONTEXT ONLY — DO NOT translate, summarize, or repeat them):"
         },
         TranslationDirection::Incoming => {
            "Previous chat messages (CONTEXT ONLY — DO NOT translate or repeat them; use them to understand references, pronouns, tone, and slang):"
         },
      };
      raw_context_block.push('\n');
      raw_context_block.push_str(header);
      raw_context_block.push('\n');
      raw_context_block.push_str(&lines.join("\n"));
   }

   if let Some(reply_text) = reply {
      let reply_header = match input.mode {
         TranslationDirection::Outgoing => {
            "Direct message being replied to (CONTEXT ONLY — make sure the translation directly answers or references it):"
         },
         TranslationDirection::Incoming => "Message being replied to (CONTEXT ONLY):",
      };
      raw_context_block.push('\n');
      raw_context_block.push_str(reply_header);
      raw_context_block.push('\n');
      raw_context_block.push_str(reply_text);
   }

   let placeholder_rule = if input.has_placeholders {
      "\nKeep placeholders like [[T0]], [[T1]] strictly unchanged."
   } else {
      ""
   };

   let direction_rule = match (input.mode, has_dialogue_context) {
      (TranslationDirection::Outgoing, true) => {
         "\nYou are translating the user's (\"You\") NEXT outgoing reply so it fits naturally and accurately into the dialogue above. Match the conversation's tone, slang/formality, pronouns, names, and references to what was just said. Return ONLY the translated reply for Target Text below, with no speaker label, quotes, or explanations."
      },
      (_, true) => {
         "\nReturn ONLY the translation of the Target Text below, with no speaker label or explanations."
      },
      _ => "",
   };

   let base_prompt = if input.custom_prompt.trim().is_empty() {
      DEFAULT_CUSTOM_PROMPT
   } else {
      input.custom_prompt.trim()
   };

   let prompt = format!(
      "{base_prompt}{placeholder_rule}{}{raw_context_block}{direction_rule}\nTarget language: {}\n\nTarget Text:\n{}",
      input.glossary_block, input.target_lang, input.masked
   );

   let context_block = match input.mode {
      TranslationDirection::Outgoing => format!("[outgoing]{raw_context_block}"),
      TranslationDirection::Incoming => raw_context_block,
   };

   SinglePrompt {
      prompt,
      context_block,
   }
}

#[must_use]
pub fn build_batch_translation_prompt(
   custom_prompt: &str,
   target_lang: &str,
   chunk: &[PreparedBatchItem],
   raw_glossary: &str,
) -> String {
   let mut entries = Vec::with_capacity(chunk.len());
   let mut has_placeholders = false;
   let mut joined_text = String::new();

   for (i, item) in chunk.iter().enumerate() {
      entries.push((i.to_string(), JsonValue::Str(item.masked.clone())));
      if !item.tokens.is_empty() {
         has_placeholders = true;
      }
      if i > 0 {
         joined_text.push('\n');
      }
      joined_text.push_str(&item.text);
   }

   let glossary_block = build_glossary_rules(raw_glossary, &joined_text);
   let base_prompt = if custom_prompt.trim().is_empty() {
      DEFAULT_CUSTOM_PROMPT
   } else {
      custom_prompt.trim()
   };

   let mut lines = vec![
      base_prompt.to_owned(),
      format!("Translate EVERY value in the JSON object below into {target_lang}."),
      "Messages are ordered chronologically; use neighboring messages as context for slang or short replies, but translate each key independently.".to_owned(),
      "Return ONLY a valid JSON object with the exact same numeric string keys (\"0\", \"1\", ...) mapped to the translated strings. No markdown or extra text.".to_owned(),
   ];

   if has_placeholders {
      lines.push("Keep placeholders like [[T0]], [[T1]] strictly unchanged.".to_owned());
   }
   if !glossary_block.trim().is_empty() {
      lines.push(glossary_block.trim().to_owned());
   }
   lines.push(JsonValue::Object(entries).to_json_string());

   lines.join("\n")
}

#[must_use]
pub fn parse_batch_json(raw: &str) -> Option<HashMap<String, String>> {
   let mut cleaned = raw.trim();
   if cleaned.starts_with("```") {
      cleaned = cleaned.trim_start_matches('`');
      if let Some(rest) = cleaned
         .strip_prefix("json")
         .or_else(|| cleaned.strip_prefix("JSON"))
      {
         cleaned = rest;
      }
      cleaned = cleaned.trim_start();
      if let Some(stripped) = cleaned.strip_suffix("```") {
         cleaned = stripped.trim_end();
      }
   }

   let mut parsed = parse_json(cleaned);

   if parsed.is_none()
      && let (Some(first), Some(last)) = (cleaned.find('{'), cleaned.rfind('}'))
         && last > first {
            parsed = parse_json(&cleaned[first..=last]);
         }

   if parsed.is_none()
      && let (Some(first), Some(last)) = (cleaned.find('['), cleaned.rfind(']'))
         && last > first {
            parsed = parse_json(&cleaned[first..=last]);
         }

   let value = parsed?;
   let mut mapped = HashMap::new();

   match value {
      JsonValue::Array(items) => {
         for (i, item) in items.iter().enumerate() {
            if let Some(s) = item.as_str().map(str::trim).filter(|s| !s.is_empty()) {
               mapped.insert(i.to_string(), s.to_owned());
            }
         }
      },
      JsonValue::Object(entries) => {
         for (k, v) in entries {
            if let Some(s) = v.as_str().map(str::trim).filter(|s| !s.is_empty()) {
               mapped.insert(k, s.to_owned());
            }
         }
      },
      _ => return None,
   }

   (!mapped.is_empty()).then_some(mapped)
}

#[must_use]
pub fn chunk_batch_items(
   items: &[PreparedBatchItem],
   max_items: usize,
   max_chars: usize,
) -> Vec<Vec<PreparedBatchItem>> {
   let mut chunks = Vec::new();
   let mut current = Vec::new();
   let mut current_chars = 0usize;

   for item in items {
      let item_chars = item.masked.len() + 12;
      if !current.is_empty()
         && (current.len() >= max_items || current_chars + item_chars > max_chars)
      {
         chunks.push(current);
         current = Vec::new();
         current_chars = 0;
      }
      current.push(item.clone());
      current_chars += item_chars;
   }

   if !current.is_empty() {
      chunks.push(current);
   }

   chunks
}

#[cfg(test)]
mod tests {
   use super::*;

   #[test]
   fn builds_glossary_rules_only_for_matching_terms() {
      let glossary = "Sunbird\nGG => Хорошая игра\nUnrelated = X";
      let rules = build_glossary_rules(glossary, "Sunbird is awesome, gg!");
      assert!(rules.contains("Keep \"Sunbird\" untranslated"));
      assert!(rules.contains("Translate \"GG\" as \"Хорошая игра\""));
      assert!(!rules.contains("Unrelated"));
   }

   #[test]
   fn parses_fenced_and_array_batch_json() {
      let fenced = "```json\n{\"0\": \"Привет\", \"1\": \"Мир\"}\n```";
      let map = parse_batch_json(fenced).expect("should parse fenced json");
      assert_eq!(map.get("0").map(String::as_str), Some("Привет"));
      assert_eq!(map.get("1").map(String::as_str), Some("Мир"));

      let arr = "Result: [\"One\", \"Two\"]";
      let map2 = parse_batch_json(arr).expect("should parse array fallback");
      assert_eq!(map2.get("0").map(String::as_str), Some("One"));
      assert_eq!(map2.get("1").map(String::as_str), Some("Two"));
   }

   #[test]
   fn builds_outgoing_dialogue_prompt_with_reply() {
      let context = vec!["Alice: Ready to play?".to_owned()];
      let built = build_single_translation_prompt(&SinglePromptInput {
         custom_prompt:    DEFAULT_CUSTOM_PROMPT,
         target_lang:      "English",
         masked:           "Погнали!",
         has_placeholders: false,
         glossary_block:   "",
         context_lines:    &context,
         reply_context:    Some("Alice: Ready to play?"),
         mode:             TranslationDirection::Outgoing,
      });
      assert!(built.prompt.contains("NEXT outgoing reply"));
      assert!(built.prompt.contains("Direct message being replied to"));
      assert!(built.context_block.starts_with("[outgoing]"));
   }
}
