//! Discord token masking/restoration and conservative Russian / English script detection.

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ProtectedText {
   pub masked:           String,
   pub tokens:           Vec<String>,
   pub has_translatable: bool,
}

const ENGLISH_WORDS: &[&str] = &[
   "the", "and", "that", "have", "for", "not", "with", "you", "this", "but", "his", "from",
   "they", "are", "was", "were", "will", "what", "when", "your", "just", "like", "know", "about",
   "would", "there", "their", "can", "don't", "it's", "i'm", "you're",
];

// Distinct Ukrainian, Bulgarian, and Serbian Cyrillic words that are not standard Russian,
// so they still get translated to Russian instead of being skipped.
const NON_RUSSIAN_CYRILLIC_WORDS: &[&str] = &[
   "що", "щось", "дуже", "його", "вона", "вони", "треба", "зараз", "дякую", "який", "яка", "був",
   "була", "було", "також", "трохи", "мабуть", "звичайно", "чому", "куди", "можна", "як", "справи",
   "робиш", "робити", "бачу", "съм", "ще", "това", "какво", "защото", "няма", "къде", "всичко",
   "моля", "искам", "мога", "трябва", "вече", "когато", "шта", "нисам", "ово", "зашто", "хтео",
   "молим", "немам", "овде",
];

fn is_letter(c: char) -> bool {
   let u = c as u32;
   matches!(
      u,
      0x0041..=0x005A
         | 0x0061..=0x007A
         | 0x00C0..=0x024F
         | 0x0370..=0x03FF
         | 0x0400..=0x04FF
         | 0x0590..=0x05FF
         | 0x0600..=0x06FF
         | 0x0E00..=0x0E7F
         | 0x3040..=0x30FF
         | 0x3400..=0x9FFF
         | 0xAC00..=0xD7AF
   )
}

fn is_cyrillic(c: char) -> bool {
   matches!(c as u32, 0x0400..=0x04FF)
}

fn is_latin_extended(c: char) -> bool {
   c.is_ascii_alphabetic() || matches!(c as u32, 0x00C0..=0x024F)
}

fn match_protected_token(text: &str, start: usize) -> Option<usize> {
   let rest = &text[start..];

   if let Some(after_open) = rest.strip_prefix("```")
      && let Some(close_rel) = after_open.find("```")
   {
      return Some(start + 3 + close_rel + 3);
   }

   if let Some(after_tick) = rest.strip_prefix('`')
      && !after_tick.starts_with('`')
   {
      for (idx, ch) in after_tick.char_indices() {
         if ch == '\n' {
            break;
         }
         if ch == '`' && idx > 0 {
            return Some(start + 1 + idx + 1);
         }
      }
   }

   if rest.starts_with('<')
      && let Some(end) = match_angle_token(rest)
   {
      return Some(start + end);
   }

   if rest.starts_with("https://") || rest.starts_with("http://") {
      let scheme_len = if rest.starts_with("https://") { 8 } else { 7 };
      let bytes = rest.as_bytes();
      let mut i = scheme_len;
      while i < bytes.len() {
         let b = bytes[i];
         if b.is_ascii_whitespace() || matches!(b, b'<' | b'>' | b')') {
            break;
         }
         if b == b'(' {
            let mut j = i + 1;
            let mut closed = false;
            while j < bytes.len() {
               let bj = bytes[j];
               if bj == b')' {
                  i = j + 1;
                  closed = true;
                  break;
               }
               if bj.is_ascii_whitespace() || matches!(bj, b'<' | b'>' | b'(') {
                  break;
               }
               j += 1;
            }
            if !closed {
               break;
            }
         } else {
            i += 1;
         }
      }
      if i > scheme_len {
         return Some(start + i);
      }
   }

   None
}

fn match_angle_token(rest: &str) -> Option<usize> {
   let close = rest.find('>')?;
   let inner = &rest[1..close];

   if let Some(after_colon) = inner
      .strip_prefix("a:")
      .or_else(|| inner.strip_prefix(':'))
      && let Some((name, id)) = after_colon.split_once(':')
      && !name.is_empty()
      && name
         .bytes()
         .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'~')
      && (15..=22).contains(&id.len())
      && id.bytes().all(|b| b.is_ascii_digit())
   {
      return Some(close + 1);
   }

   let after_prefix = if let Some(s) = inner.strip_prefix("@!") {
      Some(s)
   } else if let Some(s) = inner.strip_prefix("@&") {
      Some(s)
   } else if let Some(s) = inner.strip_prefix('@') {
      Some(s)
   } else if let Some(s) = inner.strip_prefix('#') {
      Some(s)
   } else if let Some(s) = inner.strip_prefix("t:") {
      Some(s)
   } else if let Some(s) = inner.strip_prefix('/') {
      s.split_once(':').and_then(|(cmd, tail)| {
         (!cmd.is_empty()
            && cmd
               .bytes()
               .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'_' | b' ' | b'-')))
         .then_some(tail)
      })
   } else {
      None
   }?;

   let (digits, style) = match after_prefix.split_once(':') {
      Some((d, s)) => (d, Some(s)),
      None => (after_prefix, None),
   };

   if !(1..=22).contains(&digits.len()) || !digits.bytes().all(|b| b.is_ascii_digit()) {
      return None;
   }

   if let Some(style) = style
      && (style.len() != 1
         || !matches!(
            style.as_bytes()[0],
            b't' | b'T' | b'd' | b'D' | b'f' | b'F' | b'R'
         ))
   {
      return None;
   }

   Some(close + 1)
}

#[must_use]
pub fn protect_discord_tokens(text: &str) -> ProtectedText {
   let mut tokens = Vec::new();
   let mut masked = String::with_capacity(text.len());
   let mut plain = String::with_capacity(text.len());

   let mut pos = 0;
   while pos < text.len() {
      if let Some(end) = match_protected_token(text, pos) {
         let idx = tokens.len();
         tokens.push(text[pos..end].to_owned());
         masked.push_str("[[T");
         masked.push_str(&idx.to_string());
         masked.push_str("]]");
         pos = end;
      } else {
         let ch = text[pos..].chars().next().unwrap();
         masked.push(ch);
         plain.push(ch);
         pos += ch.len_utf8();
      }
   }

   let has_translatable = plain.chars().any(is_letter);

   ProtectedText {
      masked,
      tokens,
      has_translatable,
   }
}

#[must_use]
pub fn restore_discord_tokens(text: &str, tokens: &[String]) -> String {
   if tokens.is_empty() {
      return text.to_owned();
   }

   let mut out = String::with_capacity(text.len());
   let bytes = text.as_bytes();
   let mut i = 0;

   while i < bytes.len() {
      if bytes[i] == b'[' && bytes.get(i + 1) == Some(&b'[') {
         let mut j = i + 2;
         while j < bytes.len() && bytes[j].is_ascii_whitespace() {
            j += 1;
         }
         if matches!(bytes.get(j), Some(b'T' | b't')) {
            j += 1;
            let digits_start = j;
            while j < bytes.len() && bytes[j].is_ascii_digit() {
               j += 1;
            }
            let digits_end = j;
            while j < bytes.len() && bytes[j].is_ascii_whitespace() {
               j += 1;
            }
            if digits_end > digits_start
               && bytes.get(j) == Some(&b']')
               && bytes.get(j + 1) == Some(&b']')
               && let Ok(index) = text[digits_start..digits_end].parse::<usize>()
               && let Some(token) = tokens.get(index)
            {
               out.push_str(token);
               i = j + 2;
               continue;
            }
         }
      }
      let ch = text[i..].chars().next().unwrap();
      out.push(ch);
      i += ch.len_utf8();
   }

   out
}

#[must_use]
pub fn has_translatable_text(text: &str) -> bool {
   protect_discord_tokens(text).has_translatable
}

fn strip_placeholders(masked: &str) -> String {
   let mut out = String::with_capacity(masked.len());
   let bytes = masked.as_bytes();
   let mut i = 0;
   while i < bytes.len() {
      if bytes[i] == b'[' && bytes.get(i + 1) == Some(&b'[') && bytes.get(i + 2) == Some(&b'T') {
         let mut j = i + 3;
         while j < bytes.len() && bytes[j].is_ascii_digit() {
            j += 1;
         }
         if j > i + 3 && bytes.get(j) == Some(&b']') && bytes.get(j + 1) == Some(&b']') {
            i = j + 2;
            continue;
         }
      }
      let ch = masked[i..].chars().next().unwrap();
      out.push(ch);
      i += ch.len_utf8();
   }
   out
}

fn plain_text_and_letter_count(text: &str) -> (String, usize) {
   let protected = protect_discord_tokens(text);
   let plain = strip_placeholders(&protected.masked);
   let count = plain.chars().filter(|&c| is_letter(c)).count();
   (plain, count)
}

/// Conservative check: returns true only when `text` is clearly written in Russian
/// (distinguishes Russian from Ukrainian, Bulgarian, Serbian, and Belarusian Cyrillic).
#[must_use]
pub fn is_russian(text: &str) -> bool {
   let (plain, letter_count) = plain_text_and_letter_count(text);
   if letter_count < 3 {
      return false;
   }
   let cyrillic = plain.chars().filter(|&c| is_cyrillic(c)).count();
   if (cyrillic as f64) / (letter_count as f64) < 0.8 {
      return false;
   }
   if plain
      .chars()
      .any(|c| "єіїґўђјљњћџѓќѕЄІЇҐЎЂЈЉЊЋЏЃЌЅ".contains(c))
   {
      return false;
   }
   let lower = plain.to_lowercase();
   !lower
      .split(|c: char| !is_cyrillic(c))
      .filter(|w| !w.is_empty())
      .any(|w| NON_RUSSIAN_CYRILLIC_WORDS.contains(&w))
}

/// Conservative check: returns true only when `text` is clearly written in English.
#[must_use]
pub fn is_english(text: &str) -> bool {
   let (plain, letter_count) = plain_text_and_letter_count(text);
   if letter_count < 3 {
      return false;
   }
   let ascii = plain.chars().filter(char::is_ascii_alphabetic).count();
   if (ascii as f64) / (letter_count as f64) < 0.95 {
      return false;
   }
   let lower = plain.to_lowercase();
   let hits = lower
      .split(|c: char| !(is_latin_extended(c) || c == '\''))
      .filter(|w| !w.is_empty())
      .filter(|w| ENGLISH_WORDS.contains(w))
      .count();
   hits >= 2 || (hits >= 1 && letter_count <= 24)
}

#[cfg(test)]
mod tests {
   use super::*;

   #[test]
   fn masks_and_restores_discord_tokens_and_balanced_urls() {
      let input = "Hey <@!123456789012345678> check `let x = 1` <:pog:123456789012345678> https://en.wikipedia.org/wiki/Rust_(programming_language) and ```rs\nfn main() {}\n```";
      let protected = protect_discord_tokens(input);
      assert!(protected.has_translatable);
      assert_eq!(protected.tokens.len(), 5);
      assert_eq!(
         protected.tokens[3],
         "https://en.wikipedia.org/wiki/Rust_(programming_language)"
      );
      assert_eq!(restore_discord_tokens(&protected.masked, &protected.tokens), input);
   }

   #[test]
   fn restores_lowercase_and_spaced_placeholders_and_ignores_oob() {
      let tokens = vec!["https://example.com".to_owned()];
      assert_eq!(
         restore_discord_tokens("See [[ t0 ]] and [[T9]]", &tokens),
         "See https://example.com and [[T9]]"
      );
   }

   #[test]
   fn detects_russian_and_english_conservatively() {
      assert!(is_russian("Привет, как у тебя дела сегодня?"));
      assert!(!is_russian("Привіт, як у тебе справи?"));
      assert!(!is_russian("Що ти робиш зараз?"));
      assert!(!is_russian("Какво правиш днес, всичко добре ли е?"));
      assert!(is_english("This is a great day for coding"));
      assert!(!is_english("Ich bin heute nicht hier, danke"));
      assert!(!has_translatable_text("https://discord.com <:cat:123456789012345678>"));
   }
}
