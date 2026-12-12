//! Discord token masking/restoration and conservative target-script detection
//! so auto-translation preserves code, mentions, emojis, URLs and never wastes quota.

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ProtectedText {
   pub masked:           String,
   pub tokens:           Vec<String>,
   pub has_translatable: bool,
}

const GERMAN_WORDS: &[&str] = &[
   "ich", "nicht", "und", "das", "ist", "ein", "eine", "einen", "mit", "für", "auf", "aber",
   "auch", "wie", "wir", "sie", "haben", "sind", "kann", "schon", "noch", "oder", "wenn", "dass",
   "einfach", "bitte", "danke", "hallo", "warum", "heute", "hier", "sehr", "mehr", "alles",
   "nichts", "immer", "jetzt",
];

const SPANISH_WORDS: &[&str] = &[
   "que", "para", "pero", "como", "está", "estoy", "están", "muy", "también", "porque", "cuando",
   "hola", "gracias", "bueno", "puede", "tengo", "tiene", "todo", "nada", "algo", "aquí", "ahora",
   "siempre", "nunca", "donde", "quien", "esto", "eso", "más", "por", "con", "una", "los", "las",
];

const FRENCH_WORDS: &[&str] = &[
   "mais", "avec", "pour", "dans", "sont", "c'est", "j'ai", "vous", "nous", "très", "aussi",
   "tout", "rien", "bien", "merci", "bonjour", "salut", "quoi", "pourquoi", "comment", "toujours",
   "jamais", "ici", "maintenant", "peut", "faire", "être", "avoir", "suis", "pas", "les", "des",
   "une", "est",
];

const TURKISH_WORDS: &[&str] = &[
   "bir", "ve", "bu", "için", "değil", "ama", "çok", "nasıl", "neden", "evet", "hayır",
   "teşekkür", "merhaba", "selam", "şimdi", "burada", "ben", "sen", "biz", "olan", "var", "yok",
   "gibi", "daha", "sonra", "kadar", "şey",
];

const POLISH_WORDS: &[&str] = &[
   "nie", "jest", "się", "tak", "jak", "ale", "czy", "tylko", "bardzo", "teraz", "tutaj",
   "dlaczego", "cześć", "dzięki", "proszę", "może", "będzie", "jestem", "masz", "mamy",
   "wszystko", "nic", "kiedy", "gdzie", "tego", "już",
];

const ENGLISH_WORDS: &[&str] = &[
   "the", "and", "that", "have", "for", "not", "with", "you", "this", "but", "his", "from",
   "they", "are", "was", "were", "will", "what", "when", "your", "just", "like", "know", "about",
   "would", "there", "their", "can", "don't", "it's", "i'm", "you're",
];

const NON_RUSSIAN_CYRILLIC_WORDS: &[&str] = &[
   "що", "щось", "дуже", "його", "вона", "вони", "треба", "зараз", "дякую", "який", "яка", "був",
   "була", "було", "також", "трохи", "мабуть", "звичайно", "чому", "куди", "можна", "як", "справи",
   "робиш", "робити", "бачу", "съм", "ще", "това", "какво", "защото", "няма", "къде", "всичко",
   "моля", "искам", "мога", "трябва", "вече", "когато", "шта", "нисам", "ово", "зашто", "хтео",
   "молим", "немам", "овде",
];

const UKRAINIAN_MARKER_WORDS: &[&str] = &[
   "що", "щось", "дуже", "його", "вона", "вони", "треба", "зараз", "дякую", "який", "яка", "був",
   "була", "було", "також", "трохи", "мабуть", "звичайно", "чому", "куди", "можна", "як", "справи",
   "робиш", "робити", "бачу",
];

const RUSSIAN_ONLY_WORDS: &[&str] = &[
   "привет", "как", "дела", "сегодня", "спасибо", "пожалуйста", "что", "очень", "сейчас",
   "хорошо", "нужно", "нет", "здесь", "почему", "когда", "чтобы", "который", "которая", "которые",
   "его", "она", "они", "тебя", "меня", "можно", "если", "тоже", "только", "ничего", "всегда",
   "потому",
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

fn is_kana(c: char) -> bool {
   matches!(c as u32, 0x3040..=0x30FF)
}

fn is_hanzi(c: char) -> bool {
   matches!(c as u32, 0x3400..=0x9FFF)
}

fn is_hangul(c: char) -> bool {
   matches!(c as u32, 0xAC00..=0xD7AF)
}

fn is_latin_extended(c: char) -> bool {
   c.is_ascii_alphabetic() || matches!(c as u32, 0x00C0..=0x024F)
}

/// Attempts to match a protected Discord token starting at byte offset `start`.
/// Returns the end byte index (exclusive) if matched.
fn match_protected_token(text: &str, start: usize) -> Option<usize> {
   let rest = &text[start..];

   // 1. Fenced code block ```...```
   if let Some(after_open) = rest.strip_prefix("```")
      && let Some(close_rel) = after_open.find("```") {
         return Some(start + 3 + close_rel + 3);
      }

   // 2. Inline code `...` (single line, at least 1 char)
   if let Some(after_tick) = rest.strip_prefix('`')
      && !after_tick.starts_with('`') {
         for (idx, ch) in after_tick.char_indices() {
            if ch == '\n' {
               break;
            }
            if ch == '`' && idx > 0 {
               return Some(start + 1 + idx + 1);
            }
         }
      }

   // 3. Custom emoji <a?:name:123456789012345> or mention/channel/timestamp/slash <...>
   if rest.starts_with('<')
      && let Some(end) = match_angle_token(rest) {
         return Some(start + end);
      }

   // 4. URLs http://... or https://... with balanced parentheses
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
            // Look ahead for a matching ')' without whitespace or angle brackets or nested '('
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

   // Custom emoji: a?:[\w~]+:\d{15,22}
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

   // Mentions, channels, timestamps, slash commands:
   // (?:@!?|@&|#|t:|/[\w -]+:)\d{1,22}(?::[tTdDfFR])?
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
      && (style.len() != 1 || !matches!(style.as_bytes()[0], b't' | b'T' | b'd' | b'D' | b'f' | b'F' | b'R')) {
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
                  && let Some(token) = tokens.get(index) {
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

fn iter_cyrillic_words(lower: &str) -> impl Iterator<Item = &str> {
   lower
      .split(|c: char| !is_cyrillic(c))
      .filter(|w| !w.is_empty())
}

fn iter_latin_words(lower: &str) -> impl Iterator<Item = &str> {
   lower
      .split(|c: char| !(is_latin_extended(c) || c == '\''))
      .filter(|w| !w.is_empty())
}

fn match_latin_language(
   plain: &str,
   letter_count: usize,
   words: &[&str],
   special_chars: &str,
) -> bool {
   let latin = plain.chars().filter(|&c| is_latin_extended(c)).count();
   if (latin as f64) / (letter_count as f64) < 0.9 {
      return false;
   }
   let lower = plain.to_lowercase();
   let hits = iter_latin_words(&lower)
      .filter(|w| words.contains(w))
      .count();
   let has_special = plain.chars().any(|c| special_chars.contains(c));
   hits >= 2 || (has_special && hits >= 1)
}

/// Conservative script/language check for auto-translate so messages already written
/// in the target language do not waste API quota.
#[must_use]
pub fn is_already_in_target_script(text: &str, target_lang: &str) -> bool {
   let protected = protect_discord_tokens(text);
   let plain = strip_placeholders(&protected.masked);
   let letter_count = plain.chars().filter(|&c| is_letter(c)).count();

   if letter_count < 3 {
      return false;
   }

   let lang = target_lang.trim().to_lowercase();

   if lang.contains("russian") || lang.contains("рус") || lang == "ru" {
      let cyrillic = plain.chars().filter(|&c| is_cyrillic(c)).count();
      if (cyrillic as f64) / (letter_count as f64) < 0.8 {
         return false;
      }
      if plain.chars().any(|c| "єіїґўђјљњћџѓќѕЄІЇҐЎЂЈЉЊЋЏЃЌЅ".contains(c)) {
         return false;
      }
      let lower = plain.to_lowercase();
      return !iter_cyrillic_words(&lower).any(|w| NON_RUSSIAN_CYRILLIC_WORDS.contains(&w));
   }

   if lang.contains("ukrainian") || lang.contains("укр") || lang == "uk" || lang == "ua" {
      let cyrillic = plain.chars().filter(|&c| is_cyrillic(c)).count();
      if (cyrillic as f64) / (letter_count as f64) < 0.8 {
         return false;
      }
      if plain.chars().any(|c| "ёъыэўђјљњћџѓќѕЁЪЫЭЎЂЈЉЊЋЏЃЌЅ".contains(c)) {
         return false;
      }
      let lower = plain.to_lowercase();
      if iter_cyrillic_words(&lower).any(|w| RUSSIAN_ONLY_WORDS.contains(&w)) {
         return false;
      }
      return plain.chars().any(|c| "єіїґЄІЇҐ".contains(c))
         || iter_cyrillic_words(&lower).any(|w| UKRAINIAN_MARKER_WORDS.contains(&w));
   }

   if lang.contains("japanese")
      || lang.contains("япон")
      || lang.contains("日本")
      || lang == "ja"
      || lang == "jp"
   {
      let kana = plain.chars().filter(|&c| is_kana(c)).count();
      let cjk = plain.chars().filter(|&c| is_kana(c) || is_hanzi(c)).count();
      return kana > 0 && (cjk as f64) / (letter_count as f64) >= 0.6;
   }

   if lang.contains("chinese")
      || lang.contains("китай")
      || lang.contains("中文")
      || lang == "zh"
      || lang == "cn"
   {
      let kana = plain.chars().filter(|&c| is_kana(c)).count();
      let hanzi = plain.chars().filter(|&c| is_hanzi(c)).count();
      return kana == 0 && (hanzi as f64) / (letter_count as f64) >= 0.7;
   }

   if lang.contains("korean")
      || lang.contains("корей")
      || lang.contains("한국")
      || lang == "ko"
      || lang == "kr"
   {
      let hangul = plain.chars().filter(|&c| is_hangul(c)).count();
      return (hangul as f64) / (letter_count as f64) >= 0.7;
   }

   if lang.contains("english") || lang.contains("англ") || lang == "en" {
      let ascii = plain.chars().filter(char::is_ascii_alphabetic).count();
      if (ascii as f64) / (letter_count as f64) < 0.95 {
         return false;
      }
      let lower = plain.to_lowercase();
      let hits = iter_latin_words(&lower)
         .filter(|w| ENGLISH_WORDS.contains(w))
         .count();
      return hits >= 2 || (hits >= 1 && letter_count <= 24);
   }

   if lang.contains("german") || lang.contains("deutsch") || lang.contains("немец") || lang == "de" {
      return match_latin_language(&plain, letter_count, GERMAN_WORDS, "äöüßÄÖÜ");
   }

   if lang.contains("spanish") || lang.contains("español") || lang.contains("испан") || lang == "es"
   {
      return match_latin_language(&plain, letter_count, SPANISH_WORDS, "ñ¿¡Ñ");
   }

   if lang.contains("french") || lang.contains("français") || lang.contains("франц") || lang == "fr"
   {
      return match_latin_language(&plain, letter_count, FRENCH_WORDS, "çœæàâèéêëîïôùûÇŒÆÀÂÈÉÊËÎÏÔÙÛ");
   }

   if lang.contains("turkish") || lang.contains("türk") || lang.contains("турец") || lang == "tr" {
      return match_latin_language(&plain, letter_count, TURKISH_WORDS, "ğşıİĞŞ");
   }

   if lang.contains("polish") || lang.contains("polski") || lang.contains("польск") || lang == "pl" {
      return match_latin_language(&plain, letter_count, POLISH_WORDS, "ąćęłńóśźżĄĆĘŁŃÓŚŹŻ");
   }

   false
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
      let restored = restore_discord_tokens(&protected.masked, &protected.tokens);
      assert_eq!(restored, input);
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
   fn detects_non_translatable_messages() {
      assert!(!has_translatable_text("https://discord.com <:cat:123456789012345678> <@123456789>"));
      assert!(!has_translatable_text("```js\nconsole.log(1)\n```"));
      assert!(has_translatable_text("hello https://discord.com"));
   }

   #[test]
   fn distinguishes_russian_from_ukrainian_bulgarian_serbian() {
      assert!(is_already_in_target_script("Привет, как у тебя дела сегодня?", "Russian"));
      assert!(!is_already_in_target_script("Привіт, як у тебе справи?", "Russian"));
      assert!(!is_already_in_target_script("Що ти робиш зараз?", "Russian"));
      assert!(!is_already_in_target_script("Какво правиш днес, всичко добре ли е?", "Russian"));
      assert!(is_already_in_target_script("Привіт, як у тебе справи?", "Ukrainian"));
      assert!(!is_already_in_target_script("Привет, как дела?", "Ukrainian"));
   }

   #[test]
   fn detects_cjk_and_european_languages_conservatively() {
      assert!(is_already_in_target_script("こんにちは世界", "Japanese"));
      assert!(!is_already_in_target_script("你好世界今天很好", "Japanese"));
      assert!(is_already_in_target_script("你好世界今天很好", "Chinese"));
      assert!(is_already_in_target_script("안녕하세요 반갑습니다", "Korean"));
      assert!(is_already_in_target_script("This is a great day for coding", "English"));
      assert!(is_already_in_target_script("Ich bin heute nicht hier, danke", "German"));
      assert!(!is_already_in_target_script("This is definitely English text", "German"));
      assert!(is_already_in_target_script("Hola amigo, gracias por todo", "Spanish"));
      assert!(is_already_in_target_script("Bonjour, c'est très bien merci", "French"));
      assert!(is_already_in_target_script("Merhaba, bugün nasılsın çok güzel", "Turkish"));
      assert!(is_already_in_target_script("Cześć, jak się masz dzisiaj bardzo dobrze", "Polish"));
   }
}
