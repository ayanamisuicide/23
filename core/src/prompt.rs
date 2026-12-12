//! Single-message dialogue-aware prompt construction and glossary matching.

pub const MAX_PROMPT_CONTEXT_LINES: usize = 7;

pub const DEFAULT_CUSTOM_PROMPT: &str = "You are a natural, fluent Discord chat translator. Translate the message accurately into the target language while preserving tone, internet slang, humor, emotion, and Discord markdown formatting. Adapt idioms naturally instead of literal word-for-word translation. Return ONLY the translated text without quotes, prefixes, or explanations.";

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TranslationDirection {
   Incoming,
   Outgoing,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SinglePrompt {
   pub prompt:        String,
   pub context_block: String,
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
pub fn build_glossary_rules(raw_glossary: &str, text: &str) -> String {
   let raw = raw_glossary.trim();
   if raw.is_empty() {
      return String::new();
   }

   let text_lower = text.to_lowercase();
   let mut rules = Vec::new();

   for entry in raw
      .split(['\n', ';'])
      .map(str::trim)
      .filter(|s| !s.is_empty())
   {
      let mapping = entry
         .split_once("=>")
         .or_else(|| entry.split_once("->"))
         .or_else(|| entry.split_once('='));

      if let Some((src_raw, dst_raw)) = mapping {
         let source = src_raw.trim();
         let target = dst_raw.trim();
         if !source.is_empty() && !target.is_empty() && text_lower.contains(&source.to_lowercase())
         {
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

#[must_use]
pub fn build_single_translation_prompt(input: &SinglePromptInput<'_>) -> SinglePrompt {
   let slice_start = input
      .context_lines
      .len()
      .saturating_sub(MAX_PROMPT_CONTEXT_LINES);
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
