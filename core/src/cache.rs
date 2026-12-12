//! Bounded in-memory LRU translation cache for the active session (max 500 entries).

use std::collections::{HashMap, VecDeque};

pub const MAX_CACHE_ENTRIES: usize = 500;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CachedTranslation {
   pub translated:  String,
   pub used_model:  String,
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
         && let Some(oldest) = self.order.pop_front()
      {
         self.map.remove(&oldest);
      }
      self.order.push_back(key.clone());
      self.map.insert(key, value);
   }
}

#[cfg(test)]
mod tests {
   use super::*;

   #[test]
   fn stores_fetches_and_clears_session_entries() {
      let mut cache = TranslationCache::default();
      cache.insert(
         "k1".into(),
         CachedTranslation {
            translated:  "Привет".into(),
            used_model:  "gemini-2.5-flash".into(),
            target_lang: "Russian".into(),
         },
      );
      assert_eq!(cache.len(), 1);
      assert_eq!(
         cache.get("k1").map(|c| c.translated),
         Some("Привет".into())
      );
      cache.clear();
      assert!(cache.is_empty());
   }
}
