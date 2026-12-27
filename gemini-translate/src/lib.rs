//! Gemini Translate v3.1.0 — Interactive cross-platform Rust WASM plugin for Discord Phoenix
//! (Sunbird v0.8.5+). Strictly tuned for Russian (incoming) <-> English (outgoing).
//!
//! Features:
//! - Desktop draggable floating panel (`open_floating_panel`) with live header badge & tabs
//! - Mobile native `open_page` with Pill tabs & touch presets
//! - Live RU <-> EN translator tab with `insert_composer` & recent translations feed
//! - Interactive model pool (click to pin/unpin, icon to ping-test individual models)
//! - Alt+click quick translate/hide directly on chat messages (Desktop)
//! - Editable Desktop keyboard shortcuts (`settings::define_shortcuts`)
//! - Slash commands `/tr`, `/en`, `/ru` (`commands::declare`)
//! - Dynamic channel context submenu (`menu_children`) with live active checkmarks
//! - Multi-account switch handling (`account_switched`)

mod api;
mod settings;
mod state;
mod ui_panel;

use exports::sunbird::plugin::{messages_handler::Verdict, ui_handler::Event as UiEvent};
use gemini_translate_core::{
   context::{
      EmbedData, EmbedFieldData, MessageRecord, SnapshotData, extract_message_text,
      parse_discord_messages_json,
   },
   json_util::json_str,
   models::parse_api_keys,
   prompt::TranslationDirection,
   should_translate_outgoing,
   text_guard::is_russian,
};
use sunbird::plugin::{
   commands::{
      Argument as CommandArgument, Command, Outcome as CommandOutcome, Parameter, ParameterKind,
      Value as CommandValue, declare as declare_command,
   },
   discord::get as discord_get,
   discord_write::{Write, WriteMethod, send as discord_send},
   entities::Message,
   gateway::{Filter, Payload, subscribe},
   host::{current_user, defer, running_on},
   json::Value as HostJson,
   log::{Level, write as log_write},
   messages::hook_send,
   settings::Value as SettingValue,
   types::{Icon, Place, Platform},
   ui::{
      Choice as UiChoice, MenuTarget, MessageAction, Piece, Rendered, add_menu_action,
      add_message_action, add_message_click, add_user_panel, choose, copy, current_place, decorate,
      insert_composer, keys_held, notify, toast,
   },
};
use sunbird_sdk::{Decoration, Event};

use crate::{
   api::{
      TargetOverride, TranslationResult, check_for_plugin_update, fetch_and_filter_models,
      run_model_ping, run_speed_test, translate_text, translate_text_ex,
   },
   settings::{
      AUTO_MODEL_VALUE, BTN_OPEN_DASHBOARD, PluginOptions, SHORTCUT_TOGGLE_INCOMING,
      SHORTCUT_TOGGLE_OUTGOING, SHORTCUT_TOGGLE_PANEL, SHORTCUT_TRANSLATE_CHAT,
   },
   state::{
      ActiveTab, HistoryJob, NoteTone, PendingOutgoing, RecentEntry, STATE, SandboxDirection,
   },
   ui_panel::{
      COLOR_ERR, COLOR_LOADING, COLOR_OK, COLOR_WARN, clear_sandbox_input_node,
      load_current_options, mount_header_button, open_dashboard_page, rebuild_active_tab,
      refresh_dashboard_status, set_dashboard_feedback, set_refresh_busy, set_speed_busy,
      set_update_busy, switch_dashboard_tab, sync_activity_indicators,
   },
};

const LOADING_COLOR_ARGB: u32 = 0xFF_76_AA_FF;
const ERROR_COLOR_ARGB: u32 = 0xFF_F2_3F_43;
const DISCORD_MAX_MESSAGE_LEN: usize = 2000;

#[derive(Clone, Copy, PartialEq, Eq, sunbird_sdk::Tag)]
pub enum Hook {
   // Gateway events
   GwMessageCreate,
   GwMessageUpdate,
   GwMessageDelete,
   // Decoration & message actions
   MessageNote,
   ActionTranslate,
   ActionCopy,
   ActionClear,
   // Desktop Alt+click on messages
   MsgClick,
   // Desktop channel context menu
   MenuChannel,
   // Slash commands (/tr, /en, /ru)
   CmdTr,
   CmdEn,
   CmdRu,
   // Outgoing send hook + deferred async work
   SendIntercept,
   DeferredOutgoing,
   DeferredHistory,
   DeferredClick,
   DeferredUpdateCheck,
   // Persistent chrome (header & UserPanel)
   HeaderButton,
   // Dashboard container & navigation
   DashboardRoot,
   DashboardHeader,
   DashboardStatic,
   DashboardFeedback,
   TabSegmented,
   TabChannel,
   TabTranslator,
   TabModels,
   // Tab 1: Channel
   ToggleAutoChannel,
   ToggleOutgoingChannel,
   HistorySlider,
   HistoryPreset15,
   HistoryPreset30,
   HistoryPreset50,
   BtnTranslateChat,
   BtnClearNotes,
   // Tab 2: Live Translator & Recent
   DirAuto,
   DirRu,
   DirEn,
   SandboxInput,
   BtnSandboxRun,
   BtnSandboxClear,
   BtnSandboxInsert,
   BtnSandboxCopy,
   BtnSandboxRetry,
   RecentCopy0,
   RecentCopy1,
   RecentCopy2,
   RecentCopy3,
   RecentCopy4,
   RecentInsert0,
   RecentInsert1,
   RecentInsert2,
   RecentInsert3,
   RecentInsert4,
   // Tab 3: Models & Diagnostics
   SelectModel,
   ModelPin0,
   ModelPin1,
   ModelPin2,
   ModelPin3,
   ModelPin4,
   ModelPin5,
   ModelPin6,
   ModelPin7,
   ModelTest0,
   ModelTest1,
   ModelTest2,
   ModelTest3,
   ModelTest4,
   ModelTest5,
   ModelTest6,
   ModelTest7,
   BtnRefreshModels,
   BtnSpeedTest,
   BtnResetCooldowns,
   BtnClearCache,
   BtnUpdatePlugin,
   ToggleDiagnostics,
}

impl Hook {
   pub const RECENT_COPY: [Self; 5] = [
      Self::RecentCopy0,
      Self::RecentCopy1,
      Self::RecentCopy2,
      Self::RecentCopy3,
      Self::RecentCopy4,
   ];
   pub const RECENT_INSERT: [Self; 5] = [
      Self::RecentInsert0,
      Self::RecentInsert1,
      Self::RecentInsert2,
      Self::RecentInsert3,
      Self::RecentInsert4,
   ];
   pub const MODEL_PIN: [Self; 8] = [
      Self::ModelPin0,
      Self::ModelPin1,
      Self::ModelPin2,
      Self::ModelPin3,
      Self::ModelPin4,
      Self::ModelPin5,
      Self::ModelPin6,
      Self::ModelPin7,
   ];
   pub const MODEL_TEST: [Self; 8] = [
      Self::ModelTest0,
      Self::ModelTest1,
      Self::ModelTest2,
      Self::ModelTest3,
      Self::ModelTest4,
      Self::ModelTest5,
      Self::ModelTest6,
      Self::ModelTest7,
   ];

   #[must_use]
   pub const fn recent_copy_index(self) -> Option<usize> {
      match self {
         Self::RecentCopy0 => Some(0),
         Self::RecentCopy1 => Some(1),
         Self::RecentCopy2 => Some(2),
         Self::RecentCopy3 => Some(3),
         Self::RecentCopy4 => Some(4),
         _ => None,
      }
   }

   #[must_use]
   pub const fn recent_insert_index(self) -> Option<usize> {
      match self {
         Self::RecentInsert0 => Some(0),
         Self::RecentInsert1 => Some(1),
         Self::RecentInsert2 => Some(2),
         Self::RecentInsert3 => Some(3),
         Self::RecentInsert4 => Some(4),
         _ => None,
      }
   }

   #[must_use]
   pub const fn model_pin_index(self) -> Option<usize> {
      match self {
         Self::ModelPin0 => Some(0),
         Self::ModelPin1 => Some(1),
         Self::ModelPin2 => Some(2),
         Self::ModelPin3 => Some(3),
         Self::ModelPin4 => Some(4),
         Self::ModelPin5 => Some(5),
         Self::ModelPin6 => Some(6),
         Self::ModelPin7 => Some(7),
         _ => None,
      }
   }

   #[must_use]
   pub const fn model_test_index(self) -> Option<usize> {
      match self {
         Self::ModelTest0 => Some(0),
         Self::ModelTest1 => Some(1),
         Self::ModelTest2 => Some(2),
         Self::ModelTest3 => Some(3),
         Self::ModelTest4 => Some(4),
         Self::ModelTest5 => Some(5),
         Self::ModelTest6 => Some(6),
         Self::ModelTest7 => Some(7),
         _ => None,
      }
   }
}

pub fn is_desktop() -> bool {
   matches!(
      running_on(),
      Platform::Windows | Platform::Linux | Platform::Macos
   )
}

fn sync_message_clicks(options: &PluginOptions) {
   let wanted = options.alt_click_translate && keys_held().is_some();
   let stale = STATE.with_borrow_mut(|state| {
      if !wanted {
         state.click_mount.take()
      } else if state.click_mount.is_none() {
         match add_message_click(Hook::MsgClick.into()) {
            Ok(mounted) => state.click_mount = Some(mounted),
            Err(err) => {
               log_write(
                  Level::Info,
                  &format!("gemini-translate: message click unavailable: {}", err.name()),
               );
            },
         }
         None
      } else {
         None
      }
   });
   drop(stale);
}

fn register_slash_commands() -> Vec<Command> {
   let mut out = Vec::new();
   let specs = [
      (
         Hook::CmdTr,
         "tr",
         "Перевести текст (RU ↔ EN) через Gemini",
         "Отправить сразу в чат (по умолчанию: только тебе)",
      ),
      (
         Hook::CmdEn,
         "en",
         "Перевести на английский через Gemini",
         "Отправить сразу в чат (по умолчанию: да)",
      ),
      (
         Hook::CmdRu,
         "ru",
         "Перевести на русский через Gemini",
         "Отправить сразу в чат (по умолчанию: только тебе)",
      ),
   ];

   for (tag, name, desc, send_desc) in specs {
      match declare_command(
         tag.into(),
         name,
         desc,
         None,
         &[
            Parameter {
               name:        "text".to_owned(),
               description: "Текст для перевода".to_owned(),
               kind:        ParameterKind::Text,
               required:    true,
            },
            Parameter {
               name:        "send".to_owned(),
               description: send_desc.to_owned(),
               kind:        ParameterKind::Boolean,
               required:    false,
            },
         ],
      ) {
         Ok(cmd) => out.push(cmd),
         Err(err) => {
            log_write(
               Level::Info,
               &format!("gemini-translate: /{name} unavailable: {err:?}"),
            );
         },
      }
   }
   out
}

fn build_channel_menu_choices(channel_id: u64) -> Vec<UiChoice> {
   let options = load_current_options();
   let (inc_on, out_on, job_running) = STATE.with_borrow(|s| {
      (
         s.auto_channels.contains(&channel_id),
         s.outgoing_channels.contains(&channel_id),
         s.history_job.is_some(),
      )
   });

   vec![
      UiChoice {
         label:  if inc_on {
            "✓ Входящие → Русский (ВКЛ)".to_owned()
         } else {
            "Входящие → Русский".to_owned()
         },
         icon:   None,
         danger: false,
      },
      UiChoice {
         label:  if out_on {
            "✓ Исходящие → English (ВКЛ)".to_owned()
         } else {
            "Исходящие → English".to_owned()
         },
         icon:   None,
         danger: false,
      },
      UiChoice {
         label:  if job_running {
            "Остановить перевод чата".to_owned()
         } else {
            format!("Перевести последние {}", options.history_limit)
         },
         icon:   None,
         danger: job_running,
      },
      UiChoice {
         label:  "Открыть панель управления".to_owned(),
         icon:   Some(Icon::Mana("PanelOpen".to_owned())),
         danger: false,
      },
   ]
}

struct GeminiTranslate;

#[sunbird_sdk::plugin(
   tags: Hook,
   grants: [gateway, discord_read, discord_write, http, messages],
   description: "Interactive RU <-> EN Discord translator via Gemini API: floating panel, live translator, Alt+click, slash commands, editable keybinds, key pool rotation, and 7-message dialogue context.",
   version: "3.1.0",
   author: "ayanami",
)]
impl Plugin for GeminiTranslate {
   async fn init() -> Result<(), String> {
      let cached_models = STATE.with_borrow_mut(|state| {
         state.hydrate();
         state.models.clone()
      });
      PluginOptions::define_with_models(&cached_models);
      PluginOptions::define_shortcuts();

      let (decorator, uses_markup) =
         match decorate(Hook::MessageNote.into(), Decoration::MessageContentMarkup.name(), 0) {
            Ok(dec) => (dec, true),
            Err(_) => {
               let dec = decorate(Hook::MessageNote.into(), Decoration::MessageContent.name(), 0)
                  .map_err(|e| format!("Failed to register message decorator: {e:?}"))?;
               (dec, false)
            },
         };

      let empty_filter = Filter {
         channel: None,
         guild:   None,
         author:  None,
      };

      let mut subscriptions = Vec::new();
      for (tag, ev) in [
         (Hook::GwMessageCreate, Event::MessageCreate.name()),
         (Hook::GwMessageUpdate, Event::MessageUpdate.name()),
         (Hook::GwMessageDelete, Event::MessageDelete.name()),
      ] {
         if let Ok(sub) = subscribe(tag.into(), ev, empty_filter) {
            subscriptions.push(sub);
         }
      }

      let mut actions = Vec::new();
      if let Ok(act) = add_message_action(
         Hook::ActionTranslate.into(),
         &MessageAction {
            row:         UiChoice {
               label:  "Перевести (RU ↔ EN)".to_owned(),
               icon:   Some(Icon::Mana("MagnifyingGlass".to_owned())),
               danger: false,
            },
            priority:    0,
            conditional: true,
            children:    vec![],
         },
      ) {
         actions.push(act);
      }

      if let Ok(act) = add_message_action(
         Hook::ActionCopy.into(),
         &MessageAction {
            row:         UiChoice {
               label:  "Скопировать перевод".to_owned(),
               icon:   Some(Icon::Mana("Copy".to_owned())),
               danger: false,
            },
            priority:    1,
            conditional: true,
            children:    vec![],
         },
      ) {
         actions.push(act);
      }

      if let Ok(act) = add_message_action(
         Hook::ActionClear.into(),
         &MessageAction {
            row:         UiChoice {
               label:  "Убрать перевод".to_owned(),
               icon:   Some(Icon::Mana("Trash".to_owned())),
               danger: true,
            },
            priority:    2,
            conditional: true,
            children:    vec![],
         },
      ) {
         actions.push(act);
      }

      // Desktop channel & group-DM right-click submenu (dynamic labels via `menu_children`).
      if let Ok(act) = add_menu_action(
         Hook::MenuChannel.into(),
         MenuTarget::Channel,
         &MessageAction {
            row:         UiChoice {
               label:  "Gemini Translate".to_owned(),
               icon:   Some(Icon::Mana("PanelOpen".to_owned())),
               danger: false,
            },
            priority:    0,
            conditional: false,
            children:    build_channel_menu_choices(0),
         },
      ) {
         actions.push(act);
      }

      let commands = register_slash_commands();
      let send_hook = hook_send(Hook::SendIntercept.into());
      let header = mount_header_button();
      let user_panel = add_user_panel(None).ok();

      STATE.with_borrow_mut(|state| {
         state.decorator = Some(decorator);
         state.uses_markup = uses_markup;
         state.subscriptions = subscriptions;
         state.actions = actions;
         state.commands = commands;
         state.send_hook = Some(send_hook);
         if let Some((mounted, btn)) = header {
            state.header_mount = Some(mounted);
            state.header_btn = Some(btn);
         }
         state.user_panel = user_panel;
      });

      let options = load_current_options();
      sync_message_clicks(&options);

      // Quietly check GitHub Releases for a newer version after startup.
      defer(Hook::DeferredUpdateCheck.into(), 0);

      log_write(
         Level::Info,
         &format!("gemini-translate v{} initialized", env!("CARGO_PKG_VERSION")),
      );
      Ok(())
   }

   async fn gateway_event(tag: Hook, payload: &Payload) {
      match tag {
         Hook::GwMessageDelete => {
            if let Some(id) = payload.id() {
               STATE.with_borrow_mut(|state| {
                  state.remove_note(id);
                  state.translated_edits.remove(&id);
                  state.clicked_messages.remove(&id);
               });
            }
         },
         Hook::GwMessageCreate | Hook::GwMessageUpdate => {
            let Some(msg) = payload.message() else {
               return;
            };
            let is_update = matches!(tag, Hook::GwMessageUpdate);
            handle_gateway_message(&msg, is_update).await;
         },
         _ => {},
      }
   }

   fn send(_tag: Hook, text: String, place: Place) -> Verdict {
      let Some(channel_id) = place.channel else {
         return Verdict::Keep;
      };
      let channel_enabled = STATE.with_borrow(|s| s.outgoing_channels.contains(&channel_id));
      if !channel_enabled {
         return Verdict::Keep;
      }

      if !should_translate_outgoing(&text) {
         return Verdict::Keep;
      }

      let options = load_current_options();
      if parse_api_keys(&options.api_key, &options.extra_api_keys).is_empty() {
         toast("Укажи Gemini API Key в Настройки → Sunbird → Gemini Translate");
         return Verdict::Keep;
      }

      // On Desktop, Sunbird turns Verdict::Drop into a local 404 which triggers Discord's red
      // "message failed to send" banner. When seamless mode is enabled (default on Desktop) and
      // confirm dialog is off, let Discord send normally and immediately PATCH it to English.
      if is_desktop() && options.seamless_desktop_outgoing && !options.outgoing_confirm {
         STATE.with_borrow_mut(|state| {
            state.record_seamless_send(channel_id, text);
         });
         return Verdict::Keep;
      }

      let seq = STATE.with_borrow_mut(|state| {
         let seq = state.next_outgoing_seq;
         state.next_outgoing_seq = state.next_outgoing_seq.wrapping_add(1).max(1);
         state
            .pending_outgoing
            .insert(seq, PendingOutgoing { channel_id, text });
         seq
      });
      toast("Перевожу на английский…");
      defer(Hook::DeferredOutgoing.into(), seq);
      Verdict::Drop
   }

   async fn deferred(tag: Hook, id: u64) {
      match tag {
         Hook::DeferredOutgoing => {
            if let Some(pending) = STATE.with_borrow_mut(|s| s.pending_outgoing.remove(&id)) {
               process_deferred_outgoing(pending).await;
            }
         },
         Hook::DeferredHistory => {
            translate_channel_history(id).await;
         },
         Hook::DeferredClick => {
            if let Some(record) = STATE.with_borrow_mut(|s| s.clicked_messages.remove(&id)) {
               translate_message_record(&record, None, false).await;
            }
         },
         Hook::DeferredUpdateCheck => {
            if let Ok(Some(upd)) = check_for_plugin_update(false).await {
               notify(
                  "Gemini Translate",
                  Some(&format!(
                     "Доступно обновление {} — открой вкладку «Сервис»",
                     upd.tag
                  )),
                  false,
               );
               refresh_dashboard_status();
            }
         },
         _ => {},
      }
   }

   fn action_visible(tag: Hook, message: &Message) -> bool {
      match tag {
         Hook::ActionTranslate => {
            let record = message_to_record(message);
            !extract_message_text(&record).text.is_empty()
         },
         Hook::ActionCopy => message
            .id()
            .is_some_and(|id| STATE.with_borrow(|s| s.raw_translation_for(id).is_some())),
         Hook::ActionClear => message
            .id()
            .is_some_and(|id| STATE.with_borrow(|s| s.has_note(id))),
         _ => false,
      }
   }

   async fn message_action(tag: Hook, _child: Option<u32>, message: &Message) {
      let Some(id) = message.id() else {
         return;
      };
      match tag {
         Hook::ActionCopy => {
            if let Some(raw) = STATE.with_borrow(|s| s.raw_translation_for(id)) {
               copy(&raw);
               toast("Перевод скопирован");
            }
         },
         Hook::ActionClear => {
            STATE.with_borrow_mut(|s| {
               s.remove_note(id);
            });
            refresh_dashboard_status();
         },
         Hook::ActionTranslate => {
            let record = message_to_record(message);
            let explicit_reply = message.referenced().map(|r| message_to_record(&r));
            translate_message_record(&record, explicit_reply.as_ref(), false).await;
         },
         _ => {},
      }
   }

   fn message_clicked(tag: Hook, message: &Message) -> bool {
      if !matches!(tag, Hook::MsgClick) {
         return false;
      }
      if !keys_held().is_some_and(|k| k.alt && !k.ctrl && !k.shift) {
         return false;
      }
      let Some(id) = message.id() else {
         return false;
      };
      let removed = STATE.with_borrow_mut(|s| s.remove_note(id));
      if removed {
         return true;
      }
      let record = message_to_record(message);
      if extract_message_text(&record).text.is_empty() {
         return false;
      }
      STATE.with_borrow_mut(|s| {
         s.clicked_messages.insert(id, record);
      });
      defer(Hook::DeferredClick.into(), id);
      true
   }

   fn menu_children(tag: Hook, target: MenuTarget, id: u64) -> Vec<UiChoice> {
      if !matches!(tag, Hook::MenuChannel) || !matches!(target, MenuTarget::Channel) {
         return Vec::new();
      }
      build_channel_menu_choices(id)
   }

   async fn menu_action(tag: Hook, child: Option<u32>, target: MenuTarget, id: u64) {
      if !matches!(tag, Hook::MenuChannel) || !matches!(target, MenuTarget::Channel) {
         return;
      }
      match child {
         Some(0) => {
            toggle_incoming_for_channel(id);
         },
         Some(1) => {
            toggle_outgoing_for_channel(id);
         },
         Some(2) => {
            toggle_or_start_history_job(Some(id));
         },
         Some(3) => {
            open_dashboard_page(Some(id), false);
         },
         _ => {},
      }
   }

   async fn command_with(
      tag: Hook,
      arguments: Vec<CommandArgument>,
      place: Place,
   ) -> CommandOutcome {
      let mut text = String::new();
      let mut send_opt: Option<bool> = None;
      for arg in arguments {
         match (arg.name.as_str(), arg.value) {
            ("text", CommandValue::Text(t)) => text = t,
            ("send", CommandValue::Boolean(b)) => send_opt = Some(b),
            _ => {},
         }
      }
      let trimmed = text.trim();
      if trimmed.is_empty() {
         return CommandOutcome::Reply("Укажи текст для перевода.".to_owned());
      }

      let (target_override, default_send) = match tag {
         Hook::CmdEn => (TargetOverride::English, true),
         Hook::CmdRu => (TargetOverride::Russian, false),
         Hook::CmdTr => (TargetOverride::Auto, false),
         _ => return CommandOutcome::None,
      };
      let send_to_chat = send_opt.unwrap_or(default_send);

      let options = load_current_options();
      let ctx = place
         .channel
         .map(|cid| STATE.with_borrow(|s| s.build_context(cid, None, None, None, current_user())));
      let ctx_lines = ctx.as_ref().map_or(&[][..], |c| c.lines.as_slice());

      match translate_text_ex(
         trimmed,
         &options,
         TranslationDirection::Incoming,
         true,
         target_override,
         ctx_lines,
         None,
         false,
         None,
      )
      .await
      {
         Ok(res) => {
            record_recent_translation(trimmed, &res);
            let final_text = clip_discord_message(&res.translated);
            if send_to_chat {
               CommandOutcome::Send(final_text)
            } else {
               let meta = format_meta_badge(&res);
               CommandOutcome::Reply(format!("{final_text}\n-# {meta}"))
            }
         },
         Err(err) => CommandOutcome::Reply(format!("Ошибка перевода: {err}")),
      }
   }

   fn render(tag: Hook, id: u64) -> Option<Rendered> {
      if !matches!(tag, Hook::MessageNote) {
         return None;
      }
      STATE.with_borrow(|state| {
         state
            .notes
            .iter()
            .find(|(key, _)| *key == id)
            .map(|(_, note)| {
               let color = match note.tone {
                  NoteTone::Normal => None,
                  NoteTone::Loading => Some(LOADING_COLOR_ARGB),
                  NoteTone::Error => Some(ERROR_COLOR_ARGB),
               };
               Rendered {
                  pieces: vec![Piece {
                     text:  note.text.clone(),
                     color,
                     icons: vec![],
                  }],
                  tint:   None,
               }
            })
      })
   }

   async fn setting_changed(key: String, value: SettingValue) {
      match key.as_str() {
         "preferredModel" => {
            if let SettingValue::Text(model) = value {
               STATE.with_borrow_mut(|s| s.set_pinned_override(model));
               refresh_dashboard_status();
               if is_on_models_tab() {
                  rebuild_active_tab();
               }
            }
         },
         "historyLimit" => {
            if let SettingValue::Number(n) = value
               && n.is_finite()
               && n >= 0.0
            {
               STATE.with_borrow_mut(|s| {
                  s.set_history_limit(n.round() as usize);
               });
               refresh_dashboard_status();
            }
         },
         "altClickTranslate" => {
            let options = load_current_options();
            sync_message_clicks(&options);
         },
         _ => {
            refresh_dashboard_status();
         },
      }
   }

   async fn setting_pressed(key: String) {
      match key.as_str() {
         BTN_OPEN_DASHBOARD => open_dashboard_page(None, false),
         SHORTCUT_TOGGLE_PANEL => open_dashboard_page(current_place().channel, true),
         SHORTCUT_TOGGLE_INCOMING => {
            if let Some(cid) = current_place().channel {
               toggle_incoming_for_channel(cid);
            } else {
               toast("Сначала открой текстовый канал");
            }
         },
         SHORTCUT_TOGGLE_OUTGOING => {
            if let Some(cid) = current_place().channel {
               toggle_outgoing_for_channel(cid);
            } else {
               toast("Сначала открой текстовый канал");
            }
         },
         SHORTCUT_TRANSLATE_CHAT => {
            toggle_or_start_history_job(current_place().channel);
         },
         _ => {},
      }
   }

   async fn account_switched(_user: u64) {
      STATE.with_borrow_mut(|state| {
         state.pending_seamless_sends.clear();
         state.translated_edits.clear();
      });
      sync_activity_indicators();
   }

   async fn ui_event(tag: Hook, event: UiEvent, place: Place) {
      match (tag, event) {
         (Hook::HeaderButton, UiEvent::Press) => {
            open_dashboard_page(place.channel, true);
         },
         (Hook::DashboardRoot, UiEvent::Dismissed) => {
            STATE.with_borrow_mut(|s| s.dashboard = None);
            sync_activity_indicators();
         },
         // Navigation tabs
         (Hook::TabSegmented, UiEvent::Input(val)) => {
            if let Some(tab) = ActiveTab::parse(&val) {
               switch_dashboard_tab(tab);
            }
         },
         (Hook::TabChannel, UiEvent::Press) => switch_dashboard_tab(ActiveTab::Channel),
         (Hook::TabTranslator, UiEvent::Press) => switch_dashboard_tab(ActiveTab::Translator),
         (Hook::TabModels, UiEvent::Press) => switch_dashboard_tab(ActiveTab::Models),

         // Tab 1: Channel controls
         (Hook::ToggleAutoChannel, UiEvent::Toggled(_)) => {
            let cid = STATE.with_borrow(|s| s.dashboard.as_ref().and_then(|d| d.channel_id));
            if let Some(cid) = cid {
               toggle_incoming_for_channel(cid);
            }
         },
         (Hook::ToggleOutgoingChannel, UiEvent::Toggled(_)) => {
            let cid = STATE.with_borrow(|s| s.dashboard.as_ref().and_then(|d| d.channel_id));
            if let Some(cid) = cid {
               toggle_outgoing_for_channel(cid);
            }
         },
         (Hook::HistorySlider, UiEvent::Input(val)) => {
            if let Ok(parsed) = val.trim().parse::<f32>()
               && parsed.is_finite()
               && parsed >= 0.0
            {
               let limit = STATE.with_borrow_mut(|s| s.set_history_limit(parsed.round() as usize));
               refresh_dashboard_status();
               set_dashboard_feedback(&format!("Глубина истории: {limit} сообщ."), None);
            }
         },
         (Hook::HistoryPreset15, UiEvent::Press) => apply_history_preset(15),
         (Hook::HistoryPreset30, UiEvent::Press) => apply_history_preset(30),
         (Hook::HistoryPreset50, UiEvent::Press) => apply_history_preset(50),
         (Hook::BtnTranslateChat, UiEvent::Press) => {
            let cid = STATE
               .with_borrow(|s| s.dashboard.as_ref().and_then(|d| d.channel_id))
               .or(place.channel);
            toggle_or_start_history_job(cid);
         },
         (Hook::BtnClearNotes, UiEvent::Press) => {
            STATE.with_borrow_mut(|s| s.clear_all_notes());
            let msg = "Переводы в чате скрыты (кэш сохранён)";
            set_dashboard_feedback(msg, Some(COLOR_OK));
            refresh_dashboard_status();
            toast(msg);
         },

         // Tab 2: Live Translator & Recent Feed
         (Hook::DirAuto, UiEvent::Press) => set_sandbox_direction(SandboxDirection::Auto),
         (Hook::DirRu, UiEvent::Press) => set_sandbox_direction(SandboxDirection::ToRussian),
         (Hook::DirEn, UiEvent::Press) => set_sandbox_direction(SandboxDirection::ToEnglish),
         (Hook::SandboxInput, UiEvent::Input(val)) => {
            STATE.with_borrow_mut(|s| s.sandbox.draft = val);
         },
         (Hook::SandboxInput, UiEvent::Submit(val)) => {
            STATE.with_borrow_mut(|s| s.sandbox.draft = val);
            handle_sandbox_translate(false).await;
         },
         (Hook::BtnSandboxRun, UiEvent::Press) => {
            handle_sandbox_translate(false).await;
         },
         (Hook::BtnSandboxRetry, UiEvent::Press) => {
            handle_sandbox_translate(true).await;
         },
         (Hook::BtnSandboxClear, UiEvent::Press) => {
            STATE.with_borrow_mut(|s| {
               s.sandbox.draft.clear();
               s.sandbox.result = None;
               s.sandbox.error = None;
            });
            clear_sandbox_input_node();
            rebuild_active_tab();
            set_dashboard_feedback("Поле очищено", None);
         },
         (Hook::BtnSandboxCopy, UiEvent::Press) => {
            if let Some(text) =
               STATE.with_borrow(|s| s.sandbox.result.as_ref().map(|r| r.translated.clone()))
            {
               copy(&text);
               set_dashboard_feedback("Перевод скопирован", Some(COLOR_OK));
               toast("Перевод скопирован");
            }
         },
         (Hook::BtnSandboxInsert, UiEvent::Press) => {
            if let Some(text) =
               STATE.with_borrow(|s| s.sandbox.result.as_ref().map(|r| r.translated.clone()))
            {
               insert_text_to_composer(&text);
            }
         },

         // Tab 3: Models & Diagnostics
         (Hook::SelectModel, UiEvent::Input(val)) => {
            STATE.with_borrow_mut(|s| s.set_pinned_override(val.clone()));
            let msg = if val == AUTO_MODEL_VALUE {
               "Модель: Авто (быстрая доступная)".to_owned()
            } else {
               format!("Закреплена модель: {val}")
            };
            if is_on_models_tab() {
               rebuild_active_tab();
            }
            refresh_dashboard_status();
            set_dashboard_feedback(&msg, Some(COLOR_OK));
            toast(&msg);
         },
         (Hook::BtnRefreshModels, UiEvent::Press) => {
            handle_refresh_models().await;
            if is_on_models_tab() {
               rebuild_active_tab();
            }
            refresh_dashboard_status();
         },
         (Hook::BtnSpeedTest, UiEvent::Press) => {
            handle_speed_test().await;
            if is_on_models_tab() {
               rebuild_active_tab();
            }
            refresh_dashboard_status();
         },
         (Hook::ToggleDiagnostics, UiEvent::Press) => {
            STATE.with_borrow_mut(|s| s.show_diagnostics = !s.show_diagnostics);
            rebuild_active_tab();
         },
         (Hook::BtnResetCooldowns, UiEvent::Press) => {
            handle_reset_cooldowns();
            if is_on_models_tab() {
               rebuild_active_tab();
            }
            refresh_dashboard_status();
         },
         (Hook::BtnClearCache, UiEvent::Press) => {
            handle_clear_cache();
            if is_on_models_tab() {
               rebuild_active_tab();
            }
            refresh_dashboard_status();
         },
         (Hook::BtnUpdatePlugin, UiEvent::Press) => {
            handle_update_button().await;
            refresh_dashboard_status();
         },

         // Indexed Recent & Model row actions
         (other, UiEvent::Press) => {
            if let Some(idx) = other.recent_copy_index() {
               if let Some(text) = STATE.with_borrow(|s| {
                  s.recent_translations
                     .get(idx)
                     .map(|e| e.translated.clone())
               }) {
                  copy(&text);
                  set_dashboard_feedback("Перевод скопирован", Some(COLOR_OK));
                  toast("Перевод скопирован");
               }
            } else if let Some(idx) = other.recent_insert_index() {
               if let Some(text) = STATE.with_borrow(|s| {
                  s.recent_translations
                     .get(idx)
                     .map(|e| e.translated.clone())
               }) {
                  insert_text_to_composer(&text);
               }
            } else if let Some(idx) = other.model_pin_index() {
               handle_pin_model_index(idx);
            } else if let Some(idx) = other.model_test_index() {
               handle_ping_model_index(idx).await;
            }
         },
         _ => {},
      }
   }
}

fn is_on_models_tab() -> bool {
   STATE.with_borrow(|s| {
      s.dashboard
         .as_ref()
         .is_some_and(|d| d.active_tab == ActiveTab::Models)
   })
}

fn is_on_translator_tab() -> bool {
   STATE.with_borrow(|s| {
      s.dashboard
         .as_ref()
         .is_some_and(|d| d.active_tab == ActiveTab::Translator)
   })
}

fn apply_history_preset(limit: usize) {
   let applied = STATE.with_borrow_mut(|s| s.set_history_limit(limit));
   refresh_dashboard_status();
   set_dashboard_feedback(&format!("Глубина истории: {applied} сообщ."), None);
}

fn set_sandbox_direction(dir: SandboxDirection) {
   STATE.with_borrow_mut(|s| {
      s.sandbox.direction = dir;
   });
   rebuild_active_tab();
}

fn insert_text_to_composer(text: &str) {
   match insert_composer(text) {
      Ok(()) => {
         set_dashboard_feedback("Вставлено в поле ввода чата", Some(COLOR_OK));
         toast("Вставлено в чат");
      },
      Err(err) => {
         copy(text);
         let msg = format!("Нет активного чата ({}) — скопировано в буфер", err.name());
         set_dashboard_feedback(&msg, Some(COLOR_WARN));
         toast(&msg);
      },
   }
}

fn toggle_incoming_for_channel(channel_id: u64) {
   let on = STATE.with_borrow_mut(|s| s.toggle_auto_channel(channel_id));
   let msg = if on {
      "Автоперевод входящих (→ RU): ВКЛ · перевожу чат…"
   } else {
      "Автоперевод входящих: ВЫКЛ"
   };
   refresh_dashboard_status();
   set_dashboard_feedback(msg, if on { Some(COLOR_OK) } else { None });
   toast(msg);
   if on {
      defer(Hook::DeferredHistory.into(), channel_id);
   }
}

fn toggle_outgoing_for_channel(channel_id: u64) {
   let on = STATE.with_borrow_mut(|s| s.toggle_outgoing_channel(channel_id));
   let msg = if on {
      "Автоперевод исходящих (→ EN): ВКЛ"
   } else {
      "Автоперевод исходящих: ВЫКЛ"
   };
   refresh_dashboard_status();
   set_dashboard_feedback(msg, if on { Some(COLOR_OK) } else { None });
   toast(msg);
}

fn toggle_or_start_history_job(channel_id: Option<u64>) {
   let running = STATE.with_borrow_mut(|s| {
      if let Some(job) = &mut s.history_job {
         job.cancel_requested = true;
         true
      } else {
         false
      }
   });
   if running {
      set_dashboard_feedback("Останавливаю перевод чата…", Some(COLOR_LOADING));
      sync_activity_indicators();
      toast("Останавливаю перевод чата…");
   } else if let Some(cid) = channel_id {
      defer(Hook::DeferredHistory.into(), cid);
   } else {
      toast("Сначала открой текстовый канал");
   }
}

fn record_recent_translation(original: &str, res: &TranslationResult) {
   STATE.with_borrow_mut(|state| {
      state.record_recent(RecentEntry {
         original:    original.to_owned(),
         translated:  res.translated.clone(),
         used_model:  res.used_model.clone(),
         latency_ms:  res.latency_ms,
         target_lang: res.target_lang.clone(),
         cached:      res.cached,
      });
   });
}

async fn handle_sandbox_translate(bypass_cache: bool) {
   let (draft, dir, already_busy) = STATE.with_borrow(|s| {
      (
         s.sandbox.draft.clone(),
         s.sandbox.direction,
         s.sandbox.busy,
      )
   });
   if already_busy {
      return;
   }
   let trimmed = draft.trim();
   if trimmed.is_empty() {
      let msg = "Введи текст в поле выше";
      STATE.with_borrow_mut(|s| {
         s.sandbox.error = Some(msg.to_owned());
      });
      rebuild_active_tab();
      set_dashboard_feedback(msg, Some(COLOR_WARN));
      return;
   }

   let options = load_current_options();
   if parse_api_keys(&options.api_key, &options.extra_api_keys).is_empty() {
      let msg = "Укажи Gemini API Key в настройках плагина";
      STATE.with_borrow_mut(|s| {
         s.sandbox.error = Some(msg.to_owned());
      });
      rebuild_active_tab();
      set_dashboard_feedback(msg, Some(COLOR_ERR));
      toast(msg);
      return;
   }

   STATE.with_borrow_mut(|s| {
      s.sandbox.busy = true;
      s.sandbox.error = None;
   });
   set_dashboard_feedback("Перевожу через Gemini…", Some(COLOR_LOADING));
   sync_activity_indicators();

   let target_override = match dir {
      SandboxDirection::Auto => TargetOverride::Auto,
      SandboxDirection::ToRussian => TargetOverride::Russian,
      SandboxDirection::ToEnglish => TargetOverride::English,
   };

   let outcome = translate_text_ex(
      trimmed,
      &options,
      TranslationDirection::Incoming,
      true,
      target_override,
      &[],
      None,
      bypass_cache,
      None,
   )
   .await;

   match outcome {
      Ok(res) => {
         let entry = RecentEntry {
            original:    trimmed.to_owned(),
            translated:  res.translated.clone(),
            used_model:  res.used_model.clone(),
            latency_ms:  res.latency_ms,
            target_lang: res.target_lang.clone(),
            cached:      res.cached,
         };
         let meta = format_meta_badge(&res);
         STATE.with_borrow_mut(|s| {
            s.sandbox.busy = false;
            s.sandbox.error = None;
            s.sandbox.result = Some(entry.clone());
            s.record_recent(entry);
         });
         if is_on_translator_tab() {
            rebuild_active_tab();
         }
         sync_activity_indicators();
         set_dashboard_feedback(&format!("Готово · {meta}"), Some(COLOR_OK));
      },
      Err(err) => {
         STATE.with_borrow_mut(|s| {
            s.sandbox.busy = false;
            s.sandbox.error = Some(err.clone());
         });
         if is_on_translator_tab() {
            rebuild_active_tab();
         }
         sync_activity_indicators();
         set_dashboard_feedback(&format!("Ошибка: {err}"), Some(COLOR_ERR));
      },
   }
}

fn handle_pin_model_index(idx: usize) {
   let model_id = STATE.with_borrow(|s| {
      s.dashboard
         .as_ref()
         .and_then(|d| d.shown_models.get(idx))
         .cloned()
   });
   let Some(short_id) = model_id else {
      return;
   };
   let options = load_current_options();
   let (next_val, msg) = if options.preferred_model == short_id {
      (
         AUTO_MODEL_VALUE.to_owned(),
         "Модель: Авто (быстрая доступная)".to_owned(),
      )
   } else {
      (short_id.clone(), format!("Закреплена модель: {short_id}"))
   };
   STATE.with_borrow_mut(|s| s.set_pinned_override(next_val));
   if is_on_models_tab() {
      rebuild_active_tab();
   }
   refresh_dashboard_status();
   set_dashboard_feedback(&msg, Some(COLOR_OK));
   toast(&msg);
}

async fn handle_ping_model_index(idx: usize) {
   let model_id = STATE.with_borrow(|s| {
      s.dashboard
         .as_ref()
         .and_then(|d| d.shown_models.get(idx))
         .cloned()
   });
   let Some(short_id) = model_id else {
      return;
   };
   let options = load_current_options();
   set_dashboard_feedback(&format!("Проверяю {short_id}…"), Some(COLOR_LOADING));
   let outcome = run_model_ping(&options, &short_id).await;
   if is_on_models_tab() {
      rebuild_active_tab();
   }
   refresh_dashboard_status();
   match outcome {
      Ok(res) => {
         let msg = format!("OK · {} · {} мс", res.used_model, res.latency_ms);
         set_dashboard_feedback(&msg, Some(COLOR_OK));
         toast(&msg);
      },
      Err(err) => {
         let msg = format!("{short_id}: {err}");
         set_dashboard_feedback(&msg, Some(COLOR_ERR));
         toast(&msg);
      },
   }
}

async fn translate_and_patch_own_message(
   record: &MessageRecord,
   options: &PluginOptions,
   me: Option<u64>,
) {
   let already_ours = STATE.with_borrow(|s| {
      s.translated_edits
         .get(&record.id)
         .is_some_and(|prev| prev == &record.content)
   });
   if already_ours || parse_api_keys(&options.api_key, &options.extra_api_keys).is_empty() {
      return;
   }

   STATE.with_borrow_mut(|s| {
      s.active_outgoing = s.active_outgoing.saturating_add(1);
   });
   sync_activity_indicators();

   let ctx = STATE.with_borrow(|s| {
      s.build_context(
         record.channel_id,
         Some(record.id),
         record.reply_to,
         None,
         me,
      )
   });

   let outcome = translate_text(
      &record.content,
      options,
      TranslationDirection::Outgoing,
      false,
      &ctx.lines,
      ctx.reply_line.as_deref(),
      false,
   )
   .await;

   STATE.with_borrow_mut(|s| {
      s.active_outgoing = s.active_outgoing.saturating_sub(1);
   });
   sync_activity_indicators();

   match outcome {
      Ok(res) => {
         record_recent_translation(&record.content, &res);
         let patched = clip_discord_message(&res.translated);
         if patched != record.content {
            STATE.with_borrow_mut(|s| {
               s.translated_edits.insert(record.id, patched.clone());
            });
            let body = format!(r#"{{"content":{}}}"#, json_str(&patched));
            let _ = discord_send(Write {
               method: WriteMethod::Patch,
               path:   format!("/channels/{}/messages/{}", record.channel_id, record.id),
               body:   Some(body),
            })
            .await;
         }
      },
      Err(err) => {
         toast(&format!("Ошибка перевода исходящего: {err}"));
      },
   }
}

async fn handle_gateway_message(msg: &Message, is_update: bool) {
   let record = message_to_record(msg);
   if record.id == 0 || record.channel_id == 0 {
      return;
   }

   STATE.with_borrow_mut(|state| {
      state.record_message(record.clone());
   });

   let options = load_current_options();
   let me = current_user();
   let is_mine = me.is_some() && record.author_id == me;

   // 1. Seamless Desktop outgoing send (no red 'failed to send' banner!).
   if !is_update && is_mine {
      let is_seamless =
         STATE.with_borrow_mut(|s| s.take_seamless_send(record.channel_id, &record.content));
      if is_seamless && should_translate_outgoing(&record.content) {
         translate_and_patch_own_message(&record, &options, me).await;
      }
      return;
   }

   // 2. Outgoing edit translation (always -> English, cross-platform including iOS).
   if is_update && is_mine {
      let outgoing_on = STATE.with_borrow(|s| s.outgoing_channels.contains(&record.channel_id));
      if outgoing_on && should_translate_outgoing(&record.content) {
         translate_and_patch_own_message(&record, &options, me).await;
      }
      return;
   }

   // Always skip bots in auto-translate (manual Translate still works on bot messages).
   if msg.author().is_some_and(|u| u.bot()) {
      return;
   }

   let should_auto = STATE.with_borrow(|state| {
      state.auto_channels.contains(&record.channel_id)
         || (is_update && state.has_note(record.id))
   });
   if !should_auto {
      return;
   }

   if parse_api_keys(&options.api_key, &options.extra_api_keys).is_empty() {
      return;
   }

   let extracted = extract_message_text(&record);
   if extracted.text.is_empty() {
      return;
   }
   // Incoming auto-translate always targets Russian; skip messages already in Russian.
   if !is_update && is_russian(&extracted.text) {
      return;
   }

   let explicit_reply = msg.referenced().map(|r| message_to_record(&r));
   translate_message_record(&record, explicit_reply.as_ref(), true).await;
}

async fn translate_channel_history(channel_id: u64) {
   let options = load_current_options();
   if parse_api_keys(&options.api_key, &options.extra_api_keys).is_empty() {
      let msg = "Укажи Gemini API Key в настройках плагина";
      set_dashboard_feedback(msg, Some(COLOR_ERR));
      toast(msg);
      return;
   }

   let already_running = STATE.with_borrow_mut(|s| {
      if s.history_job.is_some() {
         true
      } else {
         s.history_job = Some(HistoryJob {
            total:            0,
            done:             0,
            cancel_requested: false,
         });
         false
      }
   });
   if already_running {
      toast("Перевод чата уже запущен");
      return;
   }

   set_dashboard_feedback("Загружаю сообщения чата…", Some(COLOR_LOADING));
   sync_activity_indicators();

   let path = format!(
      "/channels/{channel_id}/messages?limit={}",
      options.history_limit
   );
   let fetched = discord_get(path).await;
   let body = match fetched {
      Ok(resp) if (200..300).contains(&resp.status) => resp.body,
      Ok(resp) => {
         STATE.with_borrow_mut(|s| s.history_job = None);
         sync_activity_indicators();
         let msg = format!("Не удалось загрузить чат (HTTP {})", resp.status);
         set_dashboard_feedback(&msg, Some(COLOR_ERR));
         toast(&msg);
         return;
      },
      Err(err) => {
         STATE.with_borrow_mut(|s| s.history_job = None);
         sync_activity_indicators();
         let msg = format!("Ошибка загрузки чата: {err:?}");
         set_dashboard_feedback(&msg, Some(COLOR_ERR));
         toast(&msg);
         return;
      },
   };

   let me = current_user();
   let history = parse_discord_messages_json(&body);

   // Seed channel dialogue ring buffer chronologically so 7-message context works for older msgs.
   STATE.with_borrow_mut(|s| {
      for item in &history {
         s.record_message(item.record.clone());
      }
   });

   // Pick non-bot, non-self, non-Russian messages that are not translated yet, newest-first
   // so the messages currently visible at the bottom of the screen translate first.
   let mut targets: Vec<MessageRecord> = history
      .into_iter()
      .filter(|item| {
         if item.is_bot {
            return false;
         }
         if me.is_some() && item.record.author_id == me {
            return false;
         }
         if STATE.with_borrow(|s| s.has_note(item.record.id)) {
            return false;
         }
         let extracted = extract_message_text(&item.record);
         !extracted.text.is_empty() && !is_russian(&extracted.text)
      })
      .map(|item| item.record)
      .collect();
   targets.reverse();

   if targets.is_empty() {
      STATE.with_borrow_mut(|s| s.history_job = None);
      sync_activity_indicators();
      let msg = "В последних сообщениях нет новых фраз для перевода";
      set_dashboard_feedback(msg, Some(COLOR_OK));
      toast(msg);
      return;
   }

   let total = targets.len();
   STATE.with_borrow_mut(|s| {
      if let Some(job) = &mut s.history_job {
         job.total = total;
      }
   });
   set_dashboard_feedback(&format!("Перевожу чат: 0 / {total}…"), Some(COLOR_LOADING));
   sync_activity_indicators();

   let mut translated_count = 0usize;
   let mut cancelled = false;

   for record in targets {
      let should_stop = STATE.with_borrow(|s| {
         s.history_job
            .as_ref()
            .is_none_or(|job| job.cancel_requested)
      });
      if should_stop {
         cancelled = true;
         break;
      }

      if translate_message_record(&record, None, true).await {
         translated_count += 1;
      }

      let done = STATE.with_borrow_mut(|s| {
         if let Some(job) = &mut s.history_job {
            job.done = job.done.saturating_add(1);
            job.done
         } else {
            total
         }
      });
      set_dashboard_feedback(
         &format!("Перевожу чат: {done} / {total}…"),
         Some(COLOR_LOADING),
      );
      sync_activity_indicators();
   }

   STATE.with_borrow_mut(|s| s.history_job = None);
   sync_activity_indicators();

   let final_msg = if cancelled {
      format!("Перевод чата остановлен (переведено: {translated_count})")
   } else {
      format!("Чат переведён: {translated_count} из {total} сообщений")
   };
   set_dashboard_feedback(&final_msg, Some(COLOR_OK));
   toast(&final_msg);
}

/// Translates a single message record and renders its inline note.
/// Returns `true` when a translation was rendered.
async fn translate_message_record(
   record: &MessageRecord,
   explicit_reply: Option<&MessageRecord>,
   quiet: bool,
) -> bool {
   let extracted = extract_message_text(record);
   if extracted.text.is_empty() {
      if !quiet {
         toast("В этом сообщении нет текста для перевода");
      }
      return false;
   }

   let already_running = STATE.with_borrow_mut(|s| !s.in_flight_messages.insert(record.id));
   if already_running {
      return false;
   }

   let options = load_current_options();
   STATE.with_borrow_mut(|s| {
      s.set_note(record.id, "Перевожу…".to_owned(), None, NoteTone::Loading);
   });
   sync_activity_indicators();

   let ctx = STATE.with_borrow(|s| {
      s.build_context(
         record.channel_id,
         Some(record.id),
         record.reply_to,
         explicit_reply,
         current_user(),
      )
   });

   let outcome = translate_text(
      &extracted.text,
      &options,
      TranslationDirection::Incoming,
      !quiet,
      &ctx.lines,
      ctx.reply_line.as_deref(),
      false,
   )
   .await;

   STATE.with_borrow_mut(|s| {
      s.in_flight_messages.remove(&record.id);
   });

   let ok = match outcome {
      Ok(res) => {
         if quiet && res.translated.trim().eq_ignore_ascii_case(extracted.text.trim()) {
            STATE.with_borrow_mut(|s| {
               s.remove_note(record.id);
            });
            false
         } else {
            record_recent_translation(&extracted.text, &res);
            let rendered = format_inline_note(&res, options.show_model_tag);
            STATE.with_borrow_mut(|s| {
               s.set_note(
                  record.id,
                  rendered,
                  Some(res.translated.clone()),
                  NoteTone::Normal,
               );
            });
            true
         }
      },
      Err(err) => {
         if quiet {
            STATE.with_borrow_mut(|s| {
               s.remove_note(record.id);
            });
            log_write(
               Level::Warn,
               &format!("gemini-translate: failed for {}: {err}", record.id),
            );
         } else {
            STATE.with_borrow_mut(|s| {
               s.set_note(
                  record.id,
                  format!("Ошибка перевода: {err}"),
                  None,
                  NoteTone::Error,
               );
            });
         }
         false
      },
   };

   sync_activity_indicators();
   ok
}

async fn process_deferred_outgoing(pending: PendingOutgoing) {
   let options = load_current_options();
   STATE.with_borrow_mut(|s| {
      s.active_outgoing = s.active_outgoing.saturating_add(1);
   });
   sync_activity_indicators();

   let ctx = STATE.with_borrow(|s| {
      s.build_context(pending.channel_id, None, None, None, current_user())
   });

   let outcome = translate_text(
      &pending.text,
      &options,
      TranslationDirection::Outgoing,
      false,
      &ctx.lines,
      ctx.reply_line.as_deref(),
      false,
   )
   .await;

   STATE.with_borrow_mut(|s| {
      s.active_outgoing = s.active_outgoing.saturating_sub(1);
   });
   sync_activity_indicators();

   match outcome {
      Ok(res) => {
         record_recent_translation(&pending.text, &res);
         let mut to_send = clip_discord_message(&res.translated);
         if options.outgoing_confirm {
            let preview = format!(
               "Оригинал:\n{}\n\nПеревод (EN · {}):\n{}",
               pending.text,
               format_meta_badge(&res),
               to_send
            );
            let picked = choose(
               Some("Отправить перевод?".to_owned()),
               Some(preview),
               vec![
                  UiChoice {
                     label:  "Отправить перевод".to_owned(),
                     icon:   Some(Icon::Mana("CheckmarkLarge".to_owned())),
                     danger: false,
                  },
                  UiChoice {
                     label:  "Отправить оригинал".to_owned(),
                     icon:   None,
                     danger: false,
                  },
                  UiChoice {
                     label:  "Отмена".to_owned(),
                     icon:   None,
                     danger: true,
                  },
               ],
            )
            .await;

            match picked {
               Some(0) => {},
               Some(1) => to_send = clip_discord_message(&pending.text),
               _ => {
                  toast("Отменено");
                  return;
               },
            }
         }

         send_channel_message(pending.channel_id, &to_send).await;
      },
      Err(err) => {
         toast(&format!("Ошибка перевода: {err}"));
         let picked = choose(
            Some("Не удалось перевести".to_owned()),
            Some(format!("{err}\n\nОтправить оригинальный текст?")),
            vec![
               UiChoice {
                  label:  "Отправить оригинал".to_owned(),
                  icon:   None,
                  danger: false,
               },
               UiChoice {
                  label:  "Отмена".to_owned(),
                  icon:   None,
                  danger: true,
               },
            ],
         )
         .await;
         if picked == Some(0) {
            send_channel_message(pending.channel_id, &clip_discord_message(&pending.text)).await;
         }
      },
   }
}

async fn send_channel_message(channel_id: u64, content: &str) {
   let body = format!(r#"{{"content":{}}}"#, json_str(content));
   match discord_send(Write {
      method: WriteMethod::Post,
      path:   format!("/channels/{channel_id}/messages"),
      body:   Some(body),
   })
   .await
   {
      Ok(resp) if (200..300).contains(&resp.status) => {},
      Ok(resp) => {
         toast(&format!("Discord отклонил отправку (HTTP {})", resp.status));
      },
      Err(err) => {
         toast(&format!("Не удалось отправить: {err:?}"));
      },
   }
}

async fn handle_refresh_models() {
   let options = load_current_options();
   set_refresh_busy(true);
   set_dashboard_feedback("Загружаю модели Gemini…", Some(COLOR_LOADING));
   let res = fetch_and_filter_models(&options, true).await;
   set_refresh_busy(false);
   match res {
      Ok(models) => {
         let top = models.first().map_or("none", |m| m.short_id.as_str());
         let msg = format!("Загружено {} моделей · топ: {top}", models.len());
         set_dashboard_feedback(&msg, Some(COLOR_OK));
         toast(&msg);
      },
      Err(err) => {
         let msg = format!("Ошибка обновления: {err}");
         set_dashboard_feedback(&msg, Some(COLOR_ERR));
         toast(&msg);
      },
   }
}

async fn handle_speed_test() {
   let options = load_current_options();
   set_speed_busy(true);
   set_dashboard_feedback("Тестирую скорость Gemini…", Some(COLOR_LOADING));
   let res = run_speed_test(&options).await;
   set_speed_busy(false);
   match res {
      Ok(res) => {
         let msg = format!(
            "OK · {} · {} мс → {}",
            res.used_model, res.latency_ms, res.translated
         );
         set_dashboard_feedback(&msg, Some(COLOR_OK));
         toast(&msg);
      },
      Err(err) => {
         let msg = format!("Ошибка теста: {err}");
         set_dashboard_feedback(&msg, Some(COLOR_ERR));
         toast(&msg);
      },
   }
}

fn handle_reset_cooldowns() {
   STATE.with_borrow_mut(|state| {
      state.cooldowns.reset_all();
      state.thinking_prefs.clear();
   });
   let msg = "Кулдауны и лимиты сессии сброшены";
   set_dashboard_feedback(msg, Some(COLOR_OK));
   toast(msg);
}

fn handle_clear_cache() {
   STATE.with_borrow_mut(|state| {
      state.cache.clear();
      state.clear_all_notes();
      state.recent_translations.clear();
   });
   let msg = "Кэш, история и переводы очищены";
   set_dashboard_feedback(msg, Some(COLOR_OK));
   toast(msg);
}

async fn handle_update_button() {
   if let Some(upd) = STATE.with_borrow(|s| s.update_available.clone()) {
      copy(&upd.wasm_url);
      let msg = format!(
         "Ссылка на {} скопирована — вставь в Sunbird → From a URL",
         upd.tag
      );
      set_dashboard_feedback(&msg, Some(COLOR_OK));
      toast(&msg);
      return;
   }

   set_update_busy(true);
   set_dashboard_feedback("Проверяю обновления на GitHub…", Some(COLOR_LOADING));
   let res = check_for_plugin_update(true).await;
   set_update_busy(false);
   match res {
      Ok(Some(upd)) => {
         let msg = format!(
            "Найдена {} — нажми кнопку выше, чтобы скопировать ссылку",
            upd.tag
         );
         set_dashboard_feedback(&msg, Some(COLOR_LOADING));
         toast(&msg);
      },
      Ok(None) => {
         let msg = format!("Установлена последняя версия v{}", env!("CARGO_PKG_VERSION"));
         set_dashboard_feedback(&msg, Some(COLOR_OK));
         toast(&msg);
      },
      Err(err) => {
         let msg = format!("Не удалось проверить обновления: {err}");
         set_dashboard_feedback(&msg, Some(COLOR_ERR));
         toast(&msg);
      },
   }
}

fn format_meta_badge(res: &TranslationResult) -> String {
   let short_model = res
      .used_model
      .strip_prefix("gemini-")
      .unwrap_or(&res.used_model);
   if res.cached {
      format!("{short_model} · кэш")
   } else {
      format!("{short_model} · {} мс", res.latency_ms)
   }
}

fn format_inline_note(res: &TranslationResult, show_tag: bool) -> String {
   if !show_tag {
      return res.translated.clone();
   }
   let meta = format_meta_badge(res);
   let uses_markup = STATE.with_borrow(|s| s.uses_markup);
   if uses_markup {
      format!("{}\n-# {meta}", res.translated)
   } else {
      format!("{}  [{meta}]", res.translated)
   }
}

fn clip_discord_message(text: &str) -> String {
   text.chars().take(DISCORD_MAX_MESSAGE_LEN).collect()
}

fn message_to_record(msg: &Message) -> MessageRecord {
   let id = msg.id().unwrap_or(0);
   let channel_id = msg.channel().unwrap_or(0);
   let (author_id, author_name) = match msg.author() {
      Some(u) => (u.id(), u.username().unwrap_or_else(|| "User".to_owned())),
      None => (None, "User".to_owned()),
   };
   let content = msg.content().unwrap_or_default();
   let reply_to = msg.reply_to();
   let json = msg.json();
   let embeds = extract_embeds_from_host_json(&json);

   let mut snapshots = Vec::new();
   for snap in msg.snapshots() {
      let snap_json = snap.json();
      snapshots.push(SnapshotData {
         content: snap.content().unwrap_or_default(),
         embeds:  extract_embeds_from_host_json(&snap_json),
      });
   }

   MessageRecord {
      id,
      channel_id,
      author_id,
      author_name,
      content,
      embeds,
      snapshots,
      timestamp_ms: None,
      reply_to,
   }
}

fn extract_embeds_from_host_json(val: &HostJson) -> Vec<EmbedData> {
   let Some(embeds_val) = val.get("embeds") else {
      return Vec::new();
   };
   let mut out = Vec::new();
   for item in embeds_val.items() {
      let title = item.get("title").and_then(|v| v.text()).unwrap_or_default();
      let description = item
         .get("description")
         .and_then(|v| v.text())
         .unwrap_or_default();
      let footer = item
         .get("footer")
         .and_then(|f| f.get("text"))
         .and_then(|v| v.text())
         .unwrap_or_default();
      let mut fields = Vec::new();
      if let Some(fields_val) = item.get("fields") {
         for f in fields_val.items() {
            fields.push(EmbedFieldData {
               name:  f.get("name").and_then(|v| v.text()).unwrap_or_default(),
               value: f.get("value").and_then(|v| v.text()).unwrap_or_default(),
            });
         }
      }
      out.push(EmbedData {
         title,
         description,
         fields,
         footer,
      });
   }
   out
}
