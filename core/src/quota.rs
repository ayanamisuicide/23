//! Lightweight in-memory cooldown & key/model rotation state.
//!
//! Avoids daily counters, RPD heuristics, and Pacific DST math: tracks short
//! rate-limit cooldowns (429/503) and session-level exhausted/no-quota pairs.

use std::collections::{HashMap, HashSet};

use crate::models::clean_api_key;

/// Stable FNV-1a 32-bit fingerprint (`<len>:<base36>`) so raw API keys are never used as map keys.
#[must_use]
pub fn get_key_fingerprint(api_key: &str) -> String {
   let trimmed = clean_api_key(api_key);
   if trimmed.is_empty() {
      return String::new();
   }
   let mut hash: u32 = 2_166_136_261;
   for unit in trimmed.encode_utf16() {
      hash ^= u32::from(unit);
      hash = hash.wrapping_mul(16_777_619);
   }
   format!("{}:{}", trimmed.len(), to_base36(hash))
}

fn to_base36(mut n: u32) -> String {
   if n == 0 {
      return "0".to_owned();
   }
   const DIGITS: &[u8; 36] = b"0123456789abcdefghijklmnopqrstuvwxyz";
   let mut buf = Vec::new();
   while n > 0 {
      buf.push(DIGITS[(n % 36) as usize]);
      n /= 36;
   }
   buf.reverse();
   String::from_utf8(buf).unwrap_or_default()
}

/// Parses Gemini `retryDelay` durations like `"45s"`, `"1m30.5s"`, `"1h2m3s"`.
#[must_use]
pub fn parse_retry_delay_ms(raw: &str) -> Option<u64> {
   let s = raw.trim().to_ascii_lowercase();
   let s = s.strip_suffix('s')?;
   let (hours, rest) = match s.split_once('h') {
      Some((h, r)) => (h.parse::<u64>().ok()?, r),
      None => (0, s),
   };
   let (minutes, secs_str) = match rest.split_once('m') {
      Some((m, r)) => (m.parse::<u64>().ok()?, r),
      None => (0, rest),
   };
   let secs = secs_str.parse::<f64>().ok()?;
   if !secs.is_finite() || secs < 0.0 {
      return None;
   }
   let total_ms = ((hours as f64 * 3600.0 + minutes as f64 * 60.0 + secs) * 1000.0).round() as u64;
   (total_ms > 0).then_some(total_ms)
}

#[must_use]
pub fn extract_retry_after_ms(detail_delays: &[String], raw_message: &str) -> Option<u64> {
   for delay in detail_delays {
      if let Some(ms) = parse_retry_delay_ms(delay) {
         return Some(ms);
      }
   }
   let lower = raw_message.to_ascii_lowercase();
   let marker = "please retry in ";
   let idx = lower.find(marker)?;
   let rest = &lower[idx + marker.len()..];
   let token = rest
      .split(|c: char| !(c.is_ascii_alphanumeric() || c == '.'))
      .next()?
      .trim_end_matches('.');
   parse_retry_delay_ms(token)
}

#[must_use]
pub fn make_scoped_cooldown_key(model_id: &str, key_fp: &str) -> String {
   if key_fp.is_empty() {
      model_id.to_owned()
   } else {
      format!("{key_fp}::{model_id}")
   }
}

#[must_use]
pub fn make_key_cooldown_key(key_fp: &str) -> String {
   format!("__key__::{key_fp}")
}

/// Session-only cooldown tracker across `(api_key, model)` pairs.
#[derive(Debug, Default, Clone)]
pub struct CooldownTracker {
   /// `scoped_key -> unix_ms` until temporary cooldown expires.
   cooldowns: HashMap<String, u64>,
   /// `scoped_key` disabled for the rest of this session (`limit: 0` or daily limit hit).
   exhausted: HashSet<String>,
}

impl CooldownTracker {
   pub fn record_success(&mut self, key_fp: &str, model_id: &str) {
      let scoped = make_scoped_cooldown_key(model_id, key_fp);
      self.cooldowns.remove(&scoped);
      self.exhausted.remove(&scoped);
      self.cooldowns.remove(&make_key_cooldown_key(key_fp));
   }

   pub fn mark_session_exhausted(&mut self, key_fp: &str, model_id: &str) {
      self.exhausted
         .insert(make_scoped_cooldown_key(model_id, key_fp));
   }

   pub fn set_cooldown(&mut self, scoped_key: &str, duration_ms: u64, now_ms: u64) {
      self.cooldowns
         .insert(scoped_key.to_owned(), now_ms.saturating_add(duration_ms));
   }

   pub fn clear_cooldown(&mut self, scoped_key: &str) {
      self.cooldowns.remove(scoped_key);
   }

   pub fn reset_all(&mut self) {
      self.cooldowns.clear();
      self.exhausted.clear();
   }

   #[must_use]
   pub fn is_exhausted(&self, key_fp: &str, model_id: &str) -> bool {
      self.exhausted
         .contains(&make_scoped_cooldown_key(model_id, key_fp))
   }

   #[must_use]
   pub fn is_on_cooldown(&self, scoped_key: &str, now_ms: u64) -> bool {
      self.cooldowns
         .get(scoped_key)
         .is_some_and(|&until| until > now_ms)
   }

   #[must_use]
   pub fn cooldown_until(&self, scoped_key: &str) -> u64 {
      self.cooldowns.get(scoped_key).copied().unwrap_or(0)
   }

   #[must_use]
   pub fn active_cooldown_count(&self, now_ms: u64) -> usize {
      let temp = self.cooldowns.values().filter(|&&t| t > now_ms).count();
      temp + self.exhausted.len()
   }
}

#[cfg(test)]
mod tests {
   use super::*;

   #[test]
   fn fingerprints_keys_and_parses_retry_delays() {
      assert_eq!(
         get_key_fingerprint("  \"abc123\" "),
         get_key_fingerprint("abc123")
      );
      assert_eq!(parse_retry_delay_ms("45s"), Some(45_000));
      assert_eq!(parse_retry_delay_ms("1m30.5s"), Some(90_500));
      assert_eq!(parse_retry_delay_ms("1h2m3s"), Some(3_723_000));
      assert_eq!(
         extract_retry_after_ms(&[], "Quota exceeded. Please retry in 23.4s."),
         Some(23_400)
      );
   }

   #[test]
   fn tracks_temporary_and_session_cooldowns() {
      let mut tracker = CooldownTracker::default();
      let scoped = make_scoped_cooldown_key("gemini-2.5-flash", "fp1");
      tracker.set_cooldown(&scoped, 65_000, 1_000);
      assert!(tracker.is_on_cooldown(&scoped, 10_000));
      assert!(!tracker.is_on_cooldown(&scoped, 70_000));

      tracker.mark_session_exhausted("fp1", "gemini-2.5-pro");
      assert!(tracker.is_exhausted("fp1", "gemini-2.5-pro"));
      assert_eq!(tracker.active_cooldown_count(10_000), 2);

      tracker.reset_all();
      assert_eq!(tracker.active_cooldown_count(10_000), 0);
   }
}
