//! Minimal zero-dependency JSON parser and serializer (RFC 8259) so `core` stays
//! tiny inside WebAssembly and runs identically in native unit tests.

use std::fmt::Write as _;

#[derive(Debug, Clone, PartialEq)]
pub enum JsonValue {
   Null,
   Bool(bool),
   Number(f64),
   Str(String),
   Array(Vec<JsonValue>),
   Object(Vec<(String, JsonValue)>),
}

impl JsonValue {
   #[must_use]
   pub fn as_str(&self) -> Option<&str> {
      match self {
         Self::Str(s) => Some(s),
         _ => None,
      }
   }

   #[must_use]
   pub fn as_bool(&self) -> Option<bool> {
      match self {
         Self::Bool(b) => Some(*b),
         _ => None,
      }
   }

   #[must_use]
   pub fn as_f64(&self) -> Option<f64> {
      match self {
         Self::Number(n) => Some(*n),
         _ => None,
      }
   }

   #[must_use]
   pub fn as_u64(&self) -> Option<u64> {
      match self {
         Self::Number(n) if *n >= 0.0 && n.is_finite() => Some(*n as u64),
         Self::Str(s) => s.parse::<u64>().ok(),
         _ => None,
      }
   }

   #[must_use]
   pub fn as_array(&self) -> Option<&[JsonValue]> {
      match self {
         Self::Array(items) => Some(items),
         _ => None,
      }
   }

   #[must_use]
   pub fn as_object(&self) -> Option<&[(String, JsonValue)]> {
      match self {
         Self::Object(entries) => Some(entries),
         _ => None,
      }
   }

   #[must_use]
   pub fn get(&self, key: &str) -> Option<&JsonValue> {
      let entries = self.as_object()?;
      entries.iter().rev().find(|(k, _)| k == key).map(|(_, v)| v)
   }

   #[must_use]
   pub fn to_json_string(&self) -> String {
      let mut out = String::new();
      self.write_to(&mut out);
      out
   }

   pub fn write_to(&self, out: &mut String) {
      match self {
         Self::Null => out.push_str("null"),
         Self::Bool(true) => out.push_str("true"),
         Self::Bool(false) => out.push_str("false"),
         Self::Number(n) => {
            if !n.is_finite() {
               out.push_str("null");
            } else if n.fract() == 0.0 && *n >= (i64::MIN as f64) && *n <= (i64::MAX as f64) {
               let _ = write!(out, "{}", *n as i64);
            } else {
               let _ = write!(out, "{n}");
            }
         },
         Self::Str(s) => write_json_str(out, s),
         Self::Array(items) => {
            out.push('[');
            for (i, item) in items.iter().enumerate() {
               if i > 0 {
                  out.push(',');
               }
               item.write_to(out);
            }
            out.push(']');
         },
         Self::Object(entries) => {
            out.push('{');
            for (i, (k, v)) in entries.iter().enumerate() {
               if i > 0 {
                  out.push(',');
               }
               write_json_str(out, k);
               out.push(':');
               v.write_to(out);
            }
            out.push('}');
         },
      }
   }
}

pub fn write_json_str(out: &mut String, text: &str) {
   out.push('"');
   for ch in text.chars() {
      match ch {
         '"' => out.push_str("\\\""),
         '\\' => out.push_str("\\\\"),
         '\n' => out.push_str("\\n"),
         '\r' => out.push_str("\\r"),
         '\t' => out.push_str("\\t"),
         '\u{08}' => out.push_str("\\b"),
         '\u{0C}' => out.push_str("\\f"),
         c if (c as u32) < 0x20 => {
            let _ = write!(out, "\\u{:04x}", c as u32);
         },
         c => out.push(c),
      }
   }
   out.push('"');
}

#[must_use]
pub fn json_str(text: &str) -> String {
   let mut out = String::with_capacity(text.len() + 2);
   write_json_str(&mut out, text);
   out
}

pub fn parse_json(input: &str) -> Option<JsonValue> {
   let mut parser = Parser {
      bytes: input.as_bytes(),
      pos:   0,
   };
   let value = parser.parse_value(0)?;
   parser.skip_ws();
   (parser.pos == parser.bytes.len()).then_some(value)
}

struct Parser<'a> {
   bytes: &'a [u8],
   pos:   usize,
}

impl Parser<'_> {
   fn skip_ws(&mut self) {
      while let Some(&b) = self.bytes.get(self.pos) {
         if matches!(b, b' ' | b'\t' | b'\n' | b'\r') {
            self.pos += 1;
         } else {
            break;
         }
      }
   }

   fn peek(&self) -> Option<u8> {
      self.bytes.get(self.pos).copied()
   }

   fn parse_value(&mut self, depth: usize) -> Option<JsonValue> {
      if depth > 64 {
         return None;
      }
      self.skip_ws();
      match self.peek()? {
         b'n' => {
            self.consume_lit(b"null")?;
            Some(JsonValue::Null)
         },
         b't' => {
            self.consume_lit(b"true")?;
            Some(JsonValue::Bool(true))
         },
         b'f' => {
            self.consume_lit(b"false")?;
            Some(JsonValue::Bool(false))
         },
         b'"' => self.parse_string().map(JsonValue::Str),
         b'[' => self.parse_array(depth + 1),
         b'{' => self.parse_object(depth + 1),
         b'-' | b'0'..=b'9' => self.parse_number().map(JsonValue::Number),
         _ => None,
      }
   }

   fn consume_lit(&mut self, lit: &[u8]) -> Option<()> {
      if self.bytes.get(self.pos..self.pos + lit.len()) == Some(lit) {
         self.pos += lit.len();
         Some(())
      } else {
         None
      }
   }

   fn parse_string(&mut self) -> Option<String> {
      if self.peek() != Some(b'"') {
         return None;
      }
      self.pos += 1;
      let mut out = String::new();
      while self.pos < self.bytes.len() {
         let b = self.bytes[self.pos];
         if b == b'"' {
            self.pos += 1;
            return Some(out);
         }
         if b == b'\\' {
            self.pos += 1;
            let esc = *self.bytes.get(self.pos)?;
            self.pos += 1;
            match esc {
               b'"' => out.push('"'),
               b'\\' => out.push('\\'),
               b'/' => out.push('/'),
               b'b' => out.push('\u{08}'),
               b'f' => out.push('\u{0C}'),
               b'n' => out.push('\n'),
               b'r' => out.push('\r'),
               b't' => out.push('\t'),
               b'u' => {
                  let unit = self.parse_hex4()?;
                  if (0xD800..=0xDBFF).contains(&unit) {
                     if self.bytes.get(self.pos..self.pos + 2) != Some(b"\\u") {
                        return None;
                     }
                     self.pos += 2;
                     let low = self.parse_hex4()?;
                     if !(0xDC00..=0xDFFF).contains(&low) {
                        return None;
                     }
                     let cp = 0x10000 + (((u32::from(unit) - 0xD800) << 10) | (u32::from(low) - 0xDC00));
                     out.push(char::from_u32(cp)?);
                  } else {
                     out.push(char::from_u32(u32::from(unit))?);
                  }
               },
               _ => return None,
            }
         } else if b < 0x20 {
            return None;
         } else {
            let rest = std::str::from_utf8(&self.bytes[self.pos..]).ok()?;
            let ch = rest.chars().next()?;
            out.push(ch);
            self.pos += ch.len_utf8();
         }
      }
      None
   }

   fn parse_hex4(&mut self) -> Option<u16> {
      let slice = self.bytes.get(self.pos..self.pos + 4)?;
      let s = std::str::from_utf8(slice).ok()?;
      let val = u16::from_str_radix(s, 16).ok()?;
      self.pos += 4;
      Some(val)
   }

   fn parse_number(&mut self) -> Option<f64> {
      let start = self.pos;
      if self.peek() == Some(b'-') {
         self.pos += 1;
      }
      match self.peek()? {
         b'0' => self.pos += 1,
         b'1'..=b'9' => {
            while matches!(self.peek(), Some(b'0'..=b'9')) {
               self.pos += 1;
            }
         },
         _ => return None,
      }
      if self.peek() == Some(b'.') {
         self.pos += 1;
         if !matches!(self.peek(), Some(b'0'..=b'9')) {
            return None;
         }
         while matches!(self.peek(), Some(b'0'..=b'9')) {
            self.pos += 1;
         }
      }
      if matches!(self.peek(), Some(b'e' | b'E')) {
         self.pos += 1;
         if matches!(self.peek(), Some(b'+' | b'-')) {
            self.pos += 1;
         }
         if !matches!(self.peek(), Some(b'0'..=b'9')) {
            return None;
         }
         while matches!(self.peek(), Some(b'0'..=b'9')) {
            self.pos += 1;
         }
      }
      let s = std::str::from_utf8(&self.bytes[start..self.pos]).ok()?;
      s.parse::<f64>().ok().filter(|n| n.is_finite())
   }

   fn parse_array(&mut self, depth: usize) -> Option<JsonValue> {
      self.pos += 1; // '['
      self.skip_ws();
      let mut items = Vec::new();
      if self.peek() == Some(b']') {
         self.pos += 1;
         return Some(JsonValue::Array(items));
      }
      loop {
         items.push(self.parse_value(depth)?);
         self.skip_ws();
         match self.peek()? {
            b',' => self.pos += 1,
            b']' => {
               self.pos += 1;
               return Some(JsonValue::Array(items));
            },
            _ => return None,
         }
      }
   }

   fn parse_object(&mut self, depth: usize) -> Option<JsonValue> {
      self.pos += 1; // '{'
      self.skip_ws();
      let mut entries = Vec::new();
      if self.peek() == Some(b'}') {
         self.pos += 1;
         return Some(JsonValue::Object(entries));
      }
      loop {
         self.skip_ws();
         let key = self.parse_string()?;
         self.skip_ws();
         if self.peek() != Some(b':') {
            return None;
         }
         self.pos += 1;
         let val = self.parse_value(depth)?;
         entries.push((key, val));
         self.skip_ws();
         match self.peek()? {
            b',' => self.pos += 1,
            b'}' => {
               self.pos += 1;
               return Some(JsonValue::Object(entries));
            },
            _ => return None,
         }
      }
   }
}

#[cfg(test)]
mod tests {
   use super::*;

   #[test]
   fn roundtrip_complex_json_including_unicode_surrogates() {
      let input = r#"{"ok":true,"n":42,"emoji":"\uD83D\uDE80","arr":[1,"a\nb",null]}"#;
      let parsed = parse_json(input).expect("valid json");
      assert_eq!(parsed.get("ok").and_then(JsonValue::as_bool), Some(true));
      assert_eq!(parsed.get("n").and_then(JsonValue::as_u64), Some(42));
      assert_eq!(parsed.get("emoji").and_then(JsonValue::as_str), Some("🚀"));
      let serialized = parsed.to_json_string();
      assert_eq!(parse_json(&serialized), Some(parsed));
   }
}
