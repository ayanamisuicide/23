//! Lightweight plugin state: RAM-only LRU cache, RAM-only cooldowns, persisted channel
//! toggles & model list, per-channel dialogue ring buffer, and live UI node handles.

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
   quota::CooldownTracker,
   serialize_models_cache,
};

use crate::sunbird::plugin::{
   gateway::Subscription,
   host::now,
   messages::SendHook,
   storage,
   ui::{Action, Decorator, Mounted, Node, UserPanel},
};

const STORAGE_MODELS: &str = "models_v2";
const STORAGE_MODELS_AT: &str = "models_at_v2";
const STORAGE_CHANNELS: &str = "channels_v2";
const STORAGE_PINNED_MODEL: &str = "pinned_model_v2";

const MAX_NOTES: usize = 500;
const MAX_CHANNEL_HISTORY: usize = 32;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum NoteTone {
   Normal,
   Loading,
   Error,
}

#[derive(Debug, Clone)]
pub struct RenderedNote {
   pub text:           String,
   pub raw_translated: Option<String>,
   pub tone:           NoteTone,
}

#[derive(Debug, Clone)]
pub struct UpdateInfo {
   pub tag:      String,
   pub wasm_url: String,
}

#[derive(Debug, Clone)]
pub struct PendingOutgoing {
   pub channel_id: u64,
   pub text:       String,
}

#[derive(Debug, Clone)]
pub struct SeamlessPending {
   pub channel_id: u64,
   pub text:       String,
   pub created_ms: u64,
}

#[derive(Debug, Clone)]
pub struct HistoryJob {
   pub total:            usize,
   pub done:             usize,
   pub cancel_requested: bool,
}

pub enum ToggleNode {
   Checkbox(Node),
   Switch(Node),
}

impl ToggleNode {
   pub fn node(&self) -> &Node {
      match self {
         Self::Checkbox(n) | Self::Switch(n) => n,
      }
   }
}

pub struct DashboardNodes {
   pub _page:          Mounted,
   pub channel_id:     Option<u64>,
   pub badge_node:     Node,
   pub status_node:    Node,
   pub feedback_node:  Node,
   pub auto_check:     Option<ToggleNode>,
   pub outgoing_check: Option<ToggleNode>,
   pub history_btn:    Option<Node>,
   pub model_select:   Option<Node>,
   pub refresh_btn:    Option<Node>,
   pub speed_btn:      Option<Node>,
   pub update_btn:     Option<Node>,
}

#[derive(Default)]
pub struct PluginState {
   pub cache:                  TranslationCache,
   pub cooldowns:              CooldownTracker,
   pub models:                 Vec<ModelInfo>,
   pub models_updated_ms:      u64,
   pub pinned_override:        Option<String>,
   pub thinking_prefs:         HashMap<String, Option<ThinkingConfig>>,
   pub auto_channels:          HashSet<u64>,
   pub outgoing_channels:      HashSet<u64>,
   pub notes:                  Vec<(u64, RenderedNote)>,
   pub channel_history:        HashMap<u64, VecDeque<MessageRecord>>,
   pub pending_outgoing:       HashMap<u64, PendingOutgoing>,
   pub pending_seamless_sends: Vec<SeamlessPending>,
   pub next_outgoing_seq:      u64,
   pub translated_edits:       HashMap<u64, String>,
   pub in_flight_messages:     HashSet<u64>,
   pub active_outgoing:        usize,
   pub history_job:            Option<HistoryJob>,
   pub update_available:       Option<UpdateInfo>,
   pub last_update_check_ms:   u64,
   pub decorator:              Option<Decorator>,
   pub uses_markup:            bool,
   pub subscriptions:          Vec<Subscription>,
   pub actions:                Vec<Action>,
   pub send_hook:              Option<SendHook>,
   pub header_mount:           Option<Mounted>,
   pub header_btn:             Option<Node>,
   pub user_panel:             Option<UserPanel>,
   pub dashboard:              Option<DashboardNodes>,
}

thread_local! {
   pub static STATE: RefCell<PluginState> = RefCell::new(PluginState {
      next_outgoing_seq: 1,
      ..PluginState::default()
   });
}

impl PluginState {
   pub fn hydrate(&mut self) {
      if let Some(raw) = storage::get(STORAGE_MODELS) {
         self.models = deserialize_models_cache(&raw);
      }
      if let Some(raw) = storage::get(STORAGE_MODELS_AT)
         && let Some(val) = parse_json(&raw).and_then(|v| v.as_u64())
      {
         self.models_updated_ms = val;
      }
      if let Some(raw) = storage::get(STORAGE_PINNED_MODEL)
         && let Some(val) = parse_json(&raw).and_then(|v| v.as_str().map(str::to_owned))
      {
         self.pinned_override = Some(val);
      }
      if let Some(raw) = storage::get(STORAGE_CHANNELS)
         && let Some(val) = parse_json(&raw)
      {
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

   pub fn persist_models(&self) {
      let _ = storage::set(STORAGE_MODELS, &serialize_models_cache(&self.models));
      let _ = storage::set(STORAGE_MODELS_AT, &self.models_updated_ms.to_string());
   }

   pub fn set_pinned_override(&mut self, value: String) {
      let json = JsonValue::Str(value.clone()).to_json_string();
      let _ = storage::set(STORAGE_PINNED_MODEL, &json);
      self.pinned_override = Some(value);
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

   pub fn set_note(
      &mut self,
      message_id: u64,
      text: String,
      raw_translated: Option<String>,
      tone: NoteTone,
   ) {
      self.notes.retain(|(id, _)| *id != message_id);
      self.notes.push((
         message_id,
         RenderedNote {
            text,
            raw_translated,
            tone,
         },
      ));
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
      if removed && let Some(dec) = &self.decorator {
         dec.invalidate(Some(message_id));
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

   #[must_use]
   pub fn raw_translation_for(&self, message_id: u64) -> Option<String> {
      self
         .notes
         .iter()
         .find(|(id, _)| *id == message_id)
         .and_then(|(_, note)| note.raw_translated.clone())
   }

   pub fn record_seamless_send(&mut self, channel_id: u64, text: String) {
      let now_ms = now();
      self
         .pending_seamless_sends
         .retain(|item| now_ms.saturating_sub(item.created_ms) < 20_000);
      self.pending_seamless_sends.push(SeamlessPending {
         channel_id,
         text,
         created_ms: now_ms,
      });
   }

   pub fn take_seamless_send(&mut self, channel_id: u64, content: &str) -> bool {
      let now_ms = now();
      self
         .pending_seamless_sends
         .retain(|item| now_ms.saturating_sub(item.created_ms) < 20_000);
      if let Some(pos) = self
         .pending_seamless_sends
         .iter()
         .position(|item| item.channel_id == channel_id && item.text == content)
      {
         self.pending_seamless_sends.remove(pos);
         true
      } else {
         false
      }
   }

   #[must_use]
   pub fn active_process_count(&self) -> usize {
      let hist = usize::from(self.history_job.is_some());
      self.in_flight_messages.len() + self.active_outgoing + hist
   }
}
