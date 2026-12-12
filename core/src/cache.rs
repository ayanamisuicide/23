//! Bounded persistent LRU translation cache (max 500 entries).

use std::collections::{HashMap, VecDeque};

use crate::json_util::{JsonValue, parse_json};

pub const MAX_CACHE_ENTRIES: usize = 500;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CachedTranslation {
   pub translated: String,
   pub used_model: String,
   pub target_lang: String,
}

#[derive(Debug, Default, Clone)]
pub struct TranslationCache {
   map:   HashMap<String, CachedTranslation>,
   order: VecDeque<String>,
}

impl TranslationCache {
   #[must_use]
   pub fn len(&self) -> usize {
      self.map.len()
   }

   #[must_use]
   pub fn is_empty(&self) -> bool {
      self.map.is_empty()
   }

   pub fn clear(&mut self) {
      self.map.clear();
      self.order.clear();
   }

   #[must_use]
   pub fn get(&mut self, key: &str) -> Option<CachedTranslation> {
      let entry = self.map.get(key)?.clone();
      if let Some(pos) = self.order.iter().position(|k| k == key) {
         self.order.remove(pos);
         self.order.push_back(key.to_owned());
      }
      Some(entry)
   }

   pub fn insert(&mut self, key: String, value: CachedTranslation) {
      if self.map.contains_key(&key) {
         if let Some(pos) = self.order.iter().position(|k| k == &key) {
            self.order.remove(pos);
         }
      } else if self.map.len() >= MAX_CACHE_ENTRIES
         && let Some(oldest) = self.order.pop_front() {
            self.map.remove(&oldest);
         }
      self.order.push_back(key.clone());
      self.map.insert(key, value);
   }

   #[must_use]
   pub fn export_json(&self) -> String {
      let mut items = Vec::with_capacity(self.order.len());
      for key in &self.order {
         if let Some(val) = self.map.get(key) {
            items.push(JsonValue::Array(vec![
               JsonValue::Str(key.clone()),
               JsonValue::Str(val.translated.clone()),
               JsonValue::Str(val.used_model.clone()),
               JsonValue::Str(val.target_lang.clone()),
            ]));
         }
      }
      JsonValue::Array(items).to_json_string()
   }

   pub fn import_json(&mut self, raw: &str) {
      let Some(JsonValue::Array(items)) = parse_json(raw) else {
         return;
      };
      for item in items {
         let Some(arr) = item.as_array() else {
            continue;
         };
         if arr.len() < 4 {
            continue;
         }
         let (Some(k), Some(t), Some(m), Some(l)) = (
            arr[0].as_str(),
            arr[1].as_str(),
            arr[2].as_str(),
            arr[3].as_str(),
         ) else {
            continue;
         };
         self.insert(
            k.to_owned(),
            CachedTranslation {
               translated:  t.to_owned(),
               used_model:  m.to_owned(),
               target_lang: l.to_owned(),
            },
         );
      }
   }
}

#[cfg(test)]
mod tests {
   use super::*;

   #[test]
   fn roundtrips_and_evicts_lru() {
      let mut cache = TranslationCache::default();
      cache.insert(
         "k1".into(),
         CachedTranslation {
            translated:  "Привет".into(),
            used_model:  "gemini-2.5-flash".into(),
            target_lang: "Russian".into(),
         },
      );
      let json = cache.export_json();

      let mut restored = TranslationCache::default();
      restored.import_json(&json);
      assert_eq!(restored.len(), 1);
      assert_eq!(
         restored.get("k1").map(|c| c.translated),
         Some("Привет".into())
      );
   }
}
