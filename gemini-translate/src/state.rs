//! Thread-local plugin state, persistent storage hydration, per-channel message
//! ring buffers, active inline translation overlays, and pending outgoing queue.

use std::{
   cell::RefCell,
   collections::{HashMap, HashSet, VecDeque},
};

use gemini_translate_core::{
   cache::TranslationCache,
   context::{
      DEFAULT_CONTEXT_MESSAGES, DialogueContext, MessageRecord, build_dialogue_context,
      snowflake_timestamp_ms,
   },
   deserialize_models_cache,
   json_util::{JsonValue, parse_json},
   models::{ModelInfo, ThinkingConfig},
   quota::QuotaTracker,
   serialize_models_cache,
};

use crate::sunbird::plugin::{
   commands::Command,
   gateway::Subscription,
   host::now,
   messages::SendHook,
   storage,
   ui::{Action, Decorator, Mounted, Node},
};

const STORAGE_CACHE: &str = "cache_v2";
const STORAGE_QUOTA: &str = "quota_v2";
const STORAGE_MODELS: &str = "models_v2";
const STORAGE_MODELS_AT: &str = "models_at_v2";
const STORAGE_CHANNELS: &str = "channels_v2";

const MAX_NOTES: usize = 600;
const MAX_CHANNEL_HISTORY: usize = 32;
const MAX_SENT_TRACKED: usize = 128;

#[derive(Debug, Clone)]
pub struct RenderedNote {
   pub text:     String,
   pub is_error: bool,
}

#[derive(Debug, Clone)]
pub struct PendingOutgoing {
   pub channel_id:  u64,
   pub text:        String,
   pub target_lang: String,
}

pub struct DashboardNodes {
   pub _dialog:         Mounted,
   pub channel_id:      Option<u64>,
   pub status_node:     Node,
   pub auto_toggle:     Option<Node>,
   pub outgoing_toggle: Option<Node>,
}

pub struct PluginState {
   pub cache:                TranslationCache,
   pub quota:                QuotaTracker,
   pub models:               Vec<ModelInfo>,
   pub models_updated_ms:    u64,
   pub thinking_prefs:       HashMap<String, Option<ThinkingConfig>>,
   pub auto_channels:        HashSet<u64>,
   pub outgoing_channels:    HashSet<u64>,
   pub notes:                Vec<(u64, RenderedNote)>,
   pub channel_history:      HashMap<u64, VecDeque<MessageRecord>>,
   pub pending_outgoing:     HashMap<u64, PendingOutgoing>,
   pub next_outgoing_seq:    u64,
   pub recent_sent_contents: VecDeque<(u64, String)>,
   pub translated_edits:     HashMap<u64, String>,
   pub in_flight_messages:   HashSet<u64>,
   pub last_tr_result:       String,
   pub decorator:            Option<Decorator>,
   pub uses_markup:          bool,
   pub subscriptions:        Vec<Subscription>,
   pub actions:              Vec<Action>,
   pub commands:             Vec<Command>,
   pub send_hook:            Option<SendHook>,
   pub header_mount:         Option<Mounted>,
   pub dashboard:            Option<DashboardNodes>,
   pub result_dialog:        Option<Mounted>,
}

impl Default for PluginState {
   fn default() -> Self {
      Self {
         cache:                TranslationCache::default(),
         quota:                QuotaTracker::default(),
         models:               Vec::new(),
         models_updated_ms:    0,
         thinking_prefs:       HashMap::new(),
         auto_channels:        HashSet::new(),
         outgoing_channels:    HashSet::new(),
         notes:                Vec::new(),
         channel_history:      HashMap::new(),
         pending_outgoing:     HashMap::new(),
         next_outgoing_seq:    1,
         recent_sent_contents: VecDeque::new(),
         translated_edits:     HashMap::new(),
         in_flight_messages:   HashSet::new(),
         last_tr_result:       String::new(),
         decorator:            None,
         uses_markup:          false,
         subscriptions:        Vec::new(),
         actions:              Vec::new(),
         commands:             Vec::new(),
         send_hook:            None,
         header_mount:         None,
         dashboard:            None,
         result_dialog:        None,
      }
   }
}

thread_local! {
   pub static STATE: RefCell<PluginState> = RefCell::new(PluginState::default());
}

impl PluginState {
   pub fn hydrate(&mut self) {
      let now_ms = now();
      if let Some(raw) = storage::get(STORAGE_CACHE) {
         self.cache.import_json(&raw);
      }
      if let Some(raw) = storage::get(STORAGE_QUOTA) {
         self.quota.import_json(&raw, now_ms);
      }
      if let Some(raw) = storage::get(STORAGE_MODELS) {
         self.models = deserialize_models_cache(&raw);
      }
      if let Some(raw) = storage::get(STORAGE_MODELS_AT) {
         if let Some(val) = parse_json(&raw).and_then(|v| v.as_u64()) {
            self.models_updated_ms = val;
         }
      }
      if let Some(raw) = storage::get(STORAGE_CHANNELS) {
         if let Some(val) = parse_json(&raw) {
            if let Some(arr) = val.get("auto").and_then(JsonValue::as_array) {
               for item in arr {
                  if let Some(id) = item.as_u64() {
                     self.auto_channels.insert(id);
                  }
               }
            }
            if let Some(arr) = val.get("outgoing").and_then(JsonValue::as_array) {
               for item in arr {
                  if let Some(id) = item.as_u64() {
                     self.outgoing_channels.insert(id);
                  }
               }
            }
         }
      }
   }

   pub fn persist_cache(&self) {
      let _ = storage::set(STORAGE_CACHE, &self.cache.export_json());
   }

   pub fn persist_quota(&self) {
      let _ = storage::set(STORAGE_QUOTA, &self.quota.export_json());
   }

   pub fn persist_models(&self) {
      let _ = storage::set(STORAGE_MODELS, &serialize_models_cache(&self.models));
      let _ = storage::set(STORAGE_MODELS_AT, &self.models_updated_ms.to_string());
   }

   pub fn persist_channels(&self) {
      let auto = JsonValue::Array(
         self.auto_channels
            .iter()
            .map(|id| JsonValue::Str(id.to_string()))
            .collect(),
      );
      let outgoing = JsonValue::Array(
         self.outgoing_channels
            .iter()
            .map(|id| JsonValue::Str(id.to_string()))
            .collect(),
      );
      let json = JsonValue::Object(vec![
         ("auto".into(), auto),
         ("outgoing".into(), outgoing),
      ])
      .to_json_string();
      let _ = storage::set(STORAGE_CHANNELS, &json);
   }

   pub fn toggle_auto_channel(&mut self, channel_id: u64) -> bool {
      let enabled = if self.auto_channels.remove(&channel_id) {
         false
      } else {
         self.auto_channels.insert(channel_id);
         true
      };
      self.persist_channels();
      enabled
   }

   pub fn toggle_outgoing_channel(&mut self, channel_id: u64) -> bool {
      let enabled = if self.outgoing_channels.remove(&channel_id) {
         false
      } else {
         self.outgoing_channels.insert(channel_id);
         true
      };
      self.persist_channels();
      enabled
   }

   pub fn record_message(&mut self, record: MessageRecord) {
      let queue = self.channel_history.entry(record.channel_id).or_default();
      if let Some(existing) = queue.iter_mut().find(|m| m.id == record.id) {
         *existing = record;
         return;
      }
      queue.push_back(record);
      while queue.len() > MAX_CHANNEL_HISTORY {
         queue.pop_front();
      }
   }

   #[must_use]
   pub fn build_context(
      &self,
      channel_id: u64,
      target_id: Option<u64>,
      reply_to: Option<u64>,
      explicit_reply: Option<&MessageRecord>,
      current_user_id: Option<u64>,
   ) -> DialogueContext {
      let list: Vec<MessageRecord> = self
         .channel_history
         .get(&channel_id)
         .map(|q| q.iter().cloned().collect())
         .unwrap_or_default();

      let target_ts = target_id
         .map(snowflake_timestamp_ms)
         .or_else(|| Some(now()));

      let found_reply = explicit_reply.cloned().or_else(|| {
         let rid = reply_to?;
         list.iter().find(|m| m.id == rid).cloned()
      });

      build_dialogue_context(
         &list,
         target_id,
         target_ts,
         DEFAULT_CONTEXT_MESSAGES,
         current_user_id,
         found_reply.as_ref(),
      )
   }

   pub fn set_note(&mut self, message_id: u64, text: String, is_error: bool) {
      self.notes.retain(|(id, _)| *id != message_id);
      self.notes.push((message_id, RenderedNote { text, is_error }));
      if self.notes.len() > MAX_NOTES {
         self.notes.remove(0);
      }
      if let Some(dec) = &self.decorator {
         dec.invalidate(Some(message_id));
      }
   }

   pub fn remove_note(&mut self, message_id: u64) -> bool {
      let before = self.notes.len();
      self.notes.retain(|(id, _)| *id != message_id);
      let removed = self.notes.len() != before;
      if removed {
         if let Some(dec) = &self.decorator {
            dec.invalidate(Some(message_id));
         }
      }
      removed
   }

   pub fn clear_all_notes(&mut self) {
      self.notes.clear();
      if let Some(dec) = &self.decorator {
         dec.invalidate(None);
      }
   }

   #[must_use]
   pub fn has_note(&self, message_id: u64) -> bool {
      self.notes.iter().any(|(id, _)| *id == message_id)
   }

   pub fn remember_sent_content(&mut self, channel_id: u64, content: String) {
      self.recent_sent_contents.push_back((channel_id, content));
      while self.recent_sent_contents.len() > MAX_SENT_TRACKED {
         self.recent_sent_contents.pop_front();
      }
   }

   pub fn take_sent_content_match(&mut self, channel_id: u64, content: &str) -> bool {
      if let Some(pos) = self
         .recent_sent_contents
         .iter()
         .position(|(ch, text)| *ch == channel_id && text == content)
      {
         self.recent_sent_contents.remove(pos);
         return true;
      }
      false
   }
}
