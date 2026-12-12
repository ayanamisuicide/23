//! Key fingerprinting, Pacific Time daily quota window (pure UTC+DST math),
//! free-tier RPD estimation, retryDelay parsing, cooldowns, and daily usage state.

use std::collections::{HashMap, HashSet};

use crate::json_util::{JsonValue, parse_json};
use crate::models::clean_api_key;

/// Stable FNV-1a 32-bit key fingerprint (`<len>:<base36>`), matching v1.11.1.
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

/// Converts days since 1970-01-01 to civil `(year, month 1..=12, day 1..=31)` (Howard Hinnant).
const fn civil_from_days(days_since_epoch: i64) -> (i64, u32, u32) {
   let z = days_since_epoch + 719_468;
   let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
   let doe = (z - era * 146_097) as u64;
   let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146_096) / 365;
   let y = (yoe as i64) + era * 400;
   let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
   let mp = (5 * doy + 2) / 153;
   let d = doy - (153 * mp + 2) / 5 + 1;
   let m = if mp < 10 { mp + 3 } else { mp - 9 };
   let year = y + if m <= 2 { 1 } else { 0 };
   (year, m as u32, d as u32)
}

/// Converts civil `(year, month 1..=12, day 1..=31)` to days since 1970-01-01.
const fn days_from_civil(year: i64, month: u32, day: u32) -> i64 {
   let y = year - if month <= 2 { 1 } else { 0 };
   let era = if y >= 0 { y } else { y - 399 } / 400;
   let yoe = (y - era * 400) as u64;
   let m = month as u64;
   let d = day as u64;
   let doy = (153 * (if m > 2 { m - 3 } else { m + 9 }) + 2) / 5 + d - 1;
   let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
   era * 146_097 + (doe as i64) - 719_468
}

/// Day of week for days since 1970-01-01 (0 = Sunday, 6 = Saturday).
const fn weekday_sun0(days_since_epoch: i64) -> i64 {
   // 1970-01-01 was Thursday (4)
   (days_since_epoch + 4).rem_euclid(7)
}

/// Exact US Pacific Time offset in seconds (`-25200` PDT or `-28800` PST).
/// Rules (since 2007): DST starts 2nd Sunday of March at 02:00 PST (10:00 UTC),
/// ends 1st Sunday of November at 02:00 PDT (09:00 UTC).
#[must_use]
pub const fn pacific_offset_secs(unix_secs: i64) -> i64 {
   let (year, _, _) = civil_from_days(unix_secs.div_euclid(86_400));

   let mar1 = days_from_civil(year, 3, 1);
   let mar1_dow = weekday_sun0(mar1);
   let first_sun_mar = (7 - mar1_dow) % 7;
   let second_sun_mar = mar1 + first_sun_mar + 7;
   let dst_start_utc = second_sun_mar * 86_400 + 10 * 3600;

   let nov1 = days_from_civil(year, 11, 1);
   let nov1_dow = weekday_sun0(nov1);
   let first_sun_nov = nov1 + (7 - nov1_dow) % 7;
   let dst_end_utc = first_sun_nov * 86_400 + 9 * 3600;

   if unix_secs >= dst_start_utc && unix_secs < dst_end_utc {
      -7 * 3600
   } else {
      -8 * 3600
   }
}

#[must_use]
pub fn get_pacific_day_key(now_ms: u64) -> String {
   let unix_secs = (now_ms / 1000) as i64;
   let local_secs = unix_secs + pacific_offset_secs(unix_secs);
   let (y, m, d) = civil_from_days(local_secs.div_euclid(86_400));
   format!("{y:04}-{m:02}-{d:02}")
}

#[must_use]
pub fn get_ms_until_pacific_midnight(now_ms: u64) -> u64 {
   let unix_secs = (now_ms / 1000) as i64;
   let local_secs = unix_secs + pacific_offset_secs(unix_secs);
   let elapsed_secs = local_secs.rem_euclid(86_400) as u64;
   let remaining_ms = 86_400u64.saturating_sub(elapsed_secs) * 1000;
   remaining_ms.max(60_000)
}

#[must_use]
pub fn estimate_free_rpd(model_id: &str) -> Option<u32> {
   let lower = model_id.to_lowercase();
   if lower.starts_with("gemma-") {
      return Some(14_400);
   }
   if lower.starts_with("gemini-") {
      if lower.contains("-lite") || lower.ends_with("-lite") || lower.contains("flash-8b") {
         return Some(500);
      }
      if lower.contains("flash") {
         return Some(20);
      }
   }
   None
}

#[must_use]
pub fn format_compact_count(count: u32) -> String {
   if count >= 1000 {
      if count.is_multiple_of(1000) {
         format!("{}K", count / 1000)
      } else {
         let tenths = (u64::from(count) * 10 + 500) / 1000;
         if tenths % 10 == 0 {
            format!("{}K", tenths / 10)
         } else {
            format!("{}.{}K", tenths / 10, tenths % 10)
         }
      }
   } else {
      count.to_string()
   }
}

#[must_use]
pub fn format_duration_ms(ms: u64) -> String {
   let total_sec = ms.div_ceil(1000).max(1);
   if total_sec >= 3600 {
      let hours = total_sec / 3600;
      let minutes = (total_sec % 3600) / 60;
      if minutes > 0 {
         format!("{hours}h {minutes}m")
      } else {
         format!("{hours}h")
      }
   } else if total_sec >= 60 {
      let minutes = total_sec / 60;
      let seconds = total_sec % 60;
      if seconds > 0 {
         format!("{minutes}m {seconds}s")
      } else {
         format!("{minutes}m")
      }
   } else {
      format!("{total_sec}s")
   }
}

#[must_use]
pub fn format_usage_badge(model_id: &str, used: u32) -> String {
   if let Some(est) = estimate_free_rpd(model_id)
      && used <= est {
         return format!("{used}/~{}", format_compact_count(est));
      }
   if used > 0 {
      format!("{used} today")
   } else {
      String::new()
   }
}

/// Parses durations like `"45s"`, `"1m30.5s"`, `"1h2m3s"`.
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

/// Persistent quota & cooldown manager across API keys and models.
#[derive(Debug, Default, Clone)]
pub struct QuotaTracker {
   pub day_key:         String,
   /// `key_fp -> model_id -> request count today`
   pub daily_counts:    HashMap<String, HashMap<String, u32>>,
   /// `key_fp -> set of model_ids exhausted for today`
   pub daily_exhausted: HashMap<String, HashSet<String>>,
   /// `key_fp -> set of model_ids with limit: 0 (no free quota)`
   pub no_quota:        HashMap<String, HashSet<String>>,
   /// `scoped_key -> unix_ms until cooldown expires`
   pub cooldowns:       HashMap<String, u64>,
}

impl QuotaTracker {
   pub fn ensure_day(&mut self, now_ms: u64) {
      let today = get_pacific_day_key(now_ms);
      if self.day_key != today {
         self.day_key = today;
         self.daily_counts.clear();
         self.daily_exhausted.clear();
      }
   }

   pub fn record_success(&mut self, key_fp: &str, model_id: &str, now_ms: u64) {
      self.ensure_day(now_ms);
      *self
         .daily_counts
         .entry(key_fp.to_owned())
         .or_default()
         .entry(model_id.to_owned())
         .or_insert(0) += 1;
      if let Some(set) = self.daily_exhausted.get_mut(key_fp) {
         set.remove(model_id);
      }
      if let Some(set) = self.no_quota.get_mut(key_fp) {
         set.remove(model_id);
      }
      self.cooldowns.remove(&make_scoped_cooldown_key(model_id, key_fp));
      self.cooldowns.remove(&make_key_cooldown_key(key_fp));
   }

   pub fn mark_no_quota(&mut self, key_fp: &str, model_id: &str) {
      self.no_quota
         .entry(key_fp.to_owned())
         .or_default()
         .insert(model_id.to_owned());
   }

   pub fn mark_daily_exhausted(&mut self, key_fp: &str, model_id: &str, now_ms: u64) {
      self.ensure_day(now_ms);
      self.daily_exhausted
         .entry(key_fp.to_owned())
         .or_default()
         .insert(model_id.to_owned());
      let until = now_ms + get_ms_until_pacific_midnight(now_ms);
      self.cooldowns
         .insert(make_scoped_cooldown_key(model_id, key_fp), until);
   }

   pub fn set_cooldown(&mut self, scoped_key: &str, duration_ms: u64, now_ms: u64) {
      self.cooldowns
         .insert(scoped_key.to_owned(), now_ms.saturating_add(duration_ms));
   }

   pub fn clear_cooldown(&mut self, scoped_key: &str) {
      self.cooldowns.remove(scoped_key);
   }

   pub fn reset_all_cooldowns(&mut self) {
      self.cooldowns.clear();
      self.daily_exhausted.clear();
      self.no_quota.clear();
   }

   #[must_use]
   pub fn is_on_cooldown(&self, scoped_key: &str, now_ms: u64) -> bool {
      self.cooldowns.get(scoped_key).is_some_and(|&until| until > now_ms)
   }

   #[must_use]
   pub fn cooldown_until(&self, scoped_key: &str) -> u64 {
      self.cooldowns.get(scoped_key).copied().unwrap_or(0)
   }

   #[must_use]
   pub fn is_no_quota(&self, key_fp: &str, model_id: &str) -> bool {
      self.no_quota
         .get(key_fp)
         .is_some_and(|set| set.contains(model_id))
   }

   #[must_use]
   pub fn total_used_today(&mut self, now_ms: u64) -> u32 {
      self.ensure_day(now_ms);
      self.daily_counts
         .values()
         .flat_map(HashMap::values)
         .copied()
         .sum()
   }

   #[must_use]
   pub fn model_used_today(&mut self, model_id: &str, now_ms: u64) -> u32 {
      self.ensure_day(now_ms);
      self.daily_counts
         .values()
         .filter_map(|m| m.get(model_id))
         .copied()
         .sum()
   }

   #[must_use]
   pub fn export_json(&self) -> String {
      let counts_obj = JsonValue::Object(
         self.daily_counts
            .iter()
            .map(|(fp, models)| {
               (
                  fp.clone(),
                  JsonValue::Object(
                     models
                        .iter()
                        .map(|(m, &c)| (m.clone(), JsonValue::Number(f64::from(c))))
                        .collect(),
                  ),
               )
            })
            .collect(),
      );
      let exhausted_obj = JsonValue::Object(
         self.daily_exhausted
            .iter()
            .map(|(fp, set)| {
               (
                  fp.clone(),
                  JsonValue::Array(set.iter().cloned().map(JsonValue::Str).collect()),
               )
            })
            .collect(),
      );
      let no_quota_obj = JsonValue::Object(
         self.no_quota
            .iter()
            .map(|(fp, set)| {
               (
                  fp.clone(),
                  JsonValue::Array(set.iter().cloned().map(JsonValue::Str).collect()),
               )
            })
            .collect(),
      );

      JsonValue::Object(vec![
         ("day".into(), JsonValue::Str(self.day_key.clone())),
         ("counts".into(), counts_obj),
         ("exhausted".into(), exhausted_obj),
         ("noQuota".into(), no_quota_obj),
      ])
      .to_json_string()
   }

   pub fn import_json(&mut self, raw: &str, now_ms: u64) {
      let Some(val) = parse_json(raw) else {
         return;
      };
      let today = get_pacific_day_key(now_ms);
      let saved_day = val.get("day").and_then(JsonValue::as_str).unwrap_or("");
      self.day_key = today.clone();

      if saved_day == today {
         if let Some(entries) = val.get("counts").and_then(JsonValue::as_object) {
            for (fp, inner) in entries {
               if let Some(models) = inner.as_object() {
                  let map = self.daily_counts.entry(fp.clone()).or_default();
                  for (m, c) in models {
                     if let Some(count) = c.as_u64() {
                        map.insert(m.clone(), count as u32);
                     }
                  }
               }
            }
         }
         if let Some(entries) = val.get("exhausted").and_then(JsonValue::as_object) {
            let until = now_ms + get_ms_until_pacific_midnight(now_ms);
            for (fp, inner) in entries {
               if let Some(arr) = inner.as_array() {
                  let set = self.daily_exhausted.entry(fp.clone()).or_default();
                  for item in arr {
                     if let Some(m) = item.as_str() {
                        set.insert(m.to_owned());
                        self.cooldowns
                           .insert(make_scoped_cooldown_key(m, fp), until);
                     }
                  }
               }
            }
         }
      }

      if let Some(entries) = val.get("noQuota").and_then(JsonValue::as_object) {
         for (fp, inner) in entries {
            if let Some(arr) = inner.as_array() {
               let set = self.no_quota.entry(fp.clone()).or_default();
               for item in arr {
                  if let Some(m) = item.as_str() {
                     set.insert(m.to_owned());
                  }
               }
            }
         }
      }
   }
}

#[cfg(test)]
mod tests {
   use super::*;

   #[test]
   fn fingerprints_keys_and_parses_retry_delays() {
      assert_eq!(get_key_fingerprint("  \"abc123\" "), get_key_fingerprint("abc123"));
      assert_eq!(parse_retry_delay_ms("45s"), Some(45_000));
      assert_eq!(parse_retry_delay_ms("1m30.5s"), Some(90_500));
      assert_eq!(parse_retry_delay_ms("1h2m3s"), Some(3_723_000));
      assert_eq!(
         extract_retry_after_ms(&[], "Quota exceeded. Please retry in 23.4s."),
         Some(23_400)
      );
   }

   #[test]
   fn computes_pacific_time_dst_and_winter_day_keys() {
      // 2026-07-15 06:30:00 UTC => PDT (-7h) => 2026-07-14 23:30:00
      let july_ms = (days_from_civil(2026, 7, 15) * 86_400 + 6 * 3600 + 1800) as u64 * 1000;
      assert_eq!(get_pacific_day_key(july_ms), "2026-07-14");
      assert_eq!(get_ms_until_pacific_midnight(july_ms), 30 * 60 * 1000);

      // 2026-12-12 07:30:00 UTC => PST (-8h) => 2026-12-11 23:30:00
      let dec_ms = (days_from_civil(2026, 12, 12) * 86_400 + 7 * 3600 + 1800) as u64 * 1000;
      assert_eq!(get_pacific_day_key(dec_ms), "2026-12-11");
      assert_eq!(get_ms_until_pacific_midnight(dec_ms), 30 * 60 * 1000);
   }

   #[test]
   fn formats_rpd_counts_and_durations() {
      assert_eq!(estimate_free_rpd("gemma-3-27b-it"), Some(14_400));
      assert_eq!(estimate_free_rpd("gemini-2.5-flash-lite"), Some(500));
      assert_eq!(estimate_free_rpd("gemini-2.5-flash"), Some(20));
      assert_eq!(format_compact_count(14_400), "14.4K");
      assert_eq!(format_duration_ms(3_661_000), "1h 1m");
      assert_eq!(format_usage_badge("gemini-2.5-flash", 5), "5/~20");
   }
}
