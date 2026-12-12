//! Outgoing message prefix & auto-channel parser (`!raw`, `!`, `!en`, `!ru`, ..., `!tr`).

use crate::text_guard::{has_translatable_text, is_already_in_target_script};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct OutgoingParseOptions<'a> {
   pub channel_enabled: bool,
   pub prefix_enabled:  bool,
   pub outgoing_lang:   &'a str,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum OutgoingParseResult {
   Passthrough(String),
   Raw(String),
   Translate {
      text:        String,
      target_lang: String,
      forced:      bool,
   },
}

#[must_use]
pub fn resolve_prefix_lang(code: &str, default_lang: &str) -> Option<&'static str> {
   match code {
      "en" => Some("English"),
      "ru" => Some("Russian"),
      "uk" | "ua" => Some("Ukrainian"),
      "de" => Some("German"),
      "es" => Some("Spanish"),
      "fr" => Some("French"),
      "it" => Some("Italian"),
      "pt" => Some("Portuguese"),
      "pl" => Some("Polish"),
      "ja" | "jp" => Some("Japanese"),
      "ko" | "kr" => Some("Korean"),
      "zh" | "cn" => Some("Chinese"),
      "tr" | "tur" => {
         if code == "tr" {
            let _ = default_lang;
         }
         Some("Turkish")
      },
      _ => None,
   }
}

#[must_use]
pub fn parse_outgoing_message(
   raw_content: &str,
   options: &OutgoingParseOptions<'_>,
) -> OutgoingParseResult {
   if raw_content.trim().is_empty() {
      return OutgoingParseResult::Passthrough(raw_content.to_owned());
   }

   let trimmed_start = raw_content.trim_start();
   if trimmed_start.starts_with('/') {
      return OutgoingParseResult::Passthrough(raw_content.to_owned());
   }

   let default_lang = if options.outgoing_lang.trim().is_empty() {
      "English"
   } else {
      options.outgoing_lang.trim()
   };

   if options.prefix_enabled
      && let Some(after_bang) = trimmed_start.strip_prefix('!') {
         // Check raw bypass: `! <text>` or `!raw <text>` (case-insensitive)
         if options.channel_enabled
            && let Some(body) = strip_raw_bypass(after_bang) {
               return OutgoingParseResult::Raw(body.to_owned());
            }

         // Check language prefix: `!<2..4 ascii letters> <text>`
         if let Some((code, body)) = split_lang_prefix(after_bang) {
            let lower = code.to_ascii_lowercase();
            let target_lang = if lower == "tr" {
               Some(default_lang.to_owned())
            } else {
               resolve_prefix_lang(&lower, default_lang).map(str::to_owned)
            };

            if let Some(target_lang) = target_lang {
               if has_translatable_text(body) {
                  return OutgoingParseResult::Translate {
                     text: body.to_owned(),
                     target_lang,
                     forced: true,
                  };
               }
               return OutgoingParseResult::Raw(body.to_owned());
            }
         }
      }

   if options.channel_enabled {
      if !has_translatable_text(raw_content)
         || is_already_in_target_script(raw_content, default_lang)
      {
         return OutgoingParseResult::Passthrough(raw_content.to_owned());
      }

      return OutgoingParseResult::Translate {
         text:        raw_content.to_owned(),
         target_lang: default_lang.to_owned(),
         forced:      false,
      };
   }

   OutgoingParseResult::Passthrough(raw_content.to_owned())
}

fn strip_raw_bypass(after_bang: &str) -> Option<&str> {
   // `! <text>`
   if after_bang
      .chars()
      .next()
      .is_some_and(char::is_whitespace)
   {
      let body = after_bang.trim_start();
      return (!body.is_empty()).then_some(body);
   }
   // `!raw <text>`
   if after_bang.len() > 3 && after_bang[..3].eq_ignore_ascii_case("raw") {
      let rest = &after_bang[3..];
      if rest.chars().next().is_some_and(char::is_whitespace) {
         let body = rest.trim_start();
         return (!body.is_empty()).then_some(body);
      }
   }
   None
}

fn split_lang_prefix(after_bang: &str) -> Option<(&str, &str)> {
   let ws_idx = after_bang.find(char::is_whitespace)?;
   let code = &after_bang[..ws_idx];
   if !(2..=4).contains(&code.len()) || !code.bytes().all(|b| b.is_ascii_alphabetic()) {
      return None;
   }
   let body = after_bang[ws_idx..].trim_start();
   (!body.is_empty()).then_some((code, body))
}

#[cfg(test)]
mod tests {
   use super::*;

   #[test]
   fn handles_prefixes_bypass_and_auto_channel() {
      let off = OutgoingParseOptions {
         channel_enabled: false,
         prefix_enabled:  true,
         outgoing_lang:   "English",
      };
      assert_eq!(
         parse_outgoing_message("!de Привет мир", &off),
         OutgoingParseResult::Translate {
            text:        "Привет мир".into(),
            target_lang: "German".into(),
            forced:      true,
         }
      );
      assert_eq!(
         parse_outgoing_message("!tr Привет", &off),
         OutgoingParseResult::Translate {
            text:        "Привет".into(),
            target_lang: "English".into(),
            forced:      true,
         }
      );
      assert_eq!(
         parse_outgoing_message("!raw Привет", &off),
         OutgoingParseResult::Passthrough("!raw Привет".into())
      );

      let on = OutgoingParseOptions {
         channel_enabled: true,
         prefix_enabled:  true,
         outgoing_lang:   "English",
      };
      assert_eq!(
         parse_outgoing_message("!raw Привет", &on),
         OutgoingParseResult::Raw("Привет".into())
      );
      assert_eq!(
         parse_outgoing_message("! Привет", &on),
         OutgoingParseResult::Raw("Привет".into())
      );
      assert_eq!(
         parse_outgoing_message("Привет, как дела?", &on),
         OutgoingParseResult::Translate {
            text:        "Привет, как дела?".into(),
            target_lang: "English".into(),
            forced:      false,
         }
      );
      assert_eq!(
         parse_outgoing_message("This is what you have for the chat", &on),
         OutgoingParseResult::Passthrough("This is what you have for the chat".into())
      );
      assert_eq!(
         parse_outgoing_message("/gt status", &on),
         OutgoingParseResult::Passthrough("/gt status".into())
      );
   }
}
