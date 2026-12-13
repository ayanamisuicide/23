//! Gemini Translate v2.4.0 — Native cross-platform Rust WASM plugin for Discord Phoenix (Sunbird).
//! Strictly tuned for Russian (incoming) ↔ English (outgoing), with seamless Desktop outgoing,
//! full-chat history translation, and live active-process indicators.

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
      add_message_action, add_user_panel, choose, copy, decorate, notify, toast,
   },
};
use sunbird_sdk::{Decoration, Event};

use crate::{
   api::{
      TranslationResult, check_for_plugin_update, fetch_and_filter_models, run_speed_test,
      translate_text,
   },
   settings::{AUTO_MODEL_VALUE, BTN_OPEN_DASHBOARD, PluginOptions},
   state::{HistoryJob, NoteTone, PendingOutgoing, STATE},
   ui_panel::{
      COLOR_ERR, COLOR_LOADING, COLOR_OK, load_current_options, mount_header_button,
      open_dashboard_page, refresh_dashboard_status, set_dashboard_feedback, set_refresh_busy,
      set_speed_busy, set_update_busy, sync_activity_indicators,
   },
};

const LOADING_COLOR_ARGB: u32 = 0xFF_8B_9B_FF;
const ERROR_COLOR_ARGB: u32 = 0xFF_F2_3F_43;
const DISCORD_MAX_MESSAGE_LEN: usize = 2000;
const HISTORY_FETCH_LIMIT: usize = 30;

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
   // Desktop channel context menu
   MenuChannel,
   // Outgoing send hook + deferred async work
   SendIntercept,
   DeferredOutgoing,
   DeferredHistory,
   DeferredUpdateCheck,
   // Control Panel & UserPanel UI nodes
   HeaderButton,
   DashboardRoot,
   DashboardStatus,
   DashboardFeedback,
   DashboardStatic,
   ToggleAutoChannel,
   ToggleOutgoingChannel,
   BtnTranslateChat,
   SelectModel,
   BtnRefreshModels,
   BtnSpeedTest,
   BtnResetCooldowns,
   BtnClearCache,
   BtnUpdatePlugin,
}

fn is_desktop() -> bool {
   matches!(
      running_on(),
      Platform::Windows | Platform::Linux | Platform::Macos
   )
}

struct GeminiTranslate;

#[sunbird_sdk::plugin(
   tags: Hook,
   grants: [gateway, discord_read, discord_write, http, messages],
   description: "Translate incoming Discord messages (and chat history) to Russian and outgoing messages to English via Gemini API with key pool rotation, 7-message dialogue context, and live progress indicators.",
   version: "2.4.0",
   author: "ayanami",
)]
impl Plugin for GeminiTranslate {
   async fn init() -> Result<(), String> {
      let cached_models = STATE.with_borrow_mut(|state| {
         state.hydrate();
         state.models.clone()
      });
      PluginOptions::define_with_models(&cached_models);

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
               icon:   Some(Icon::Mana("Id".to_owned())),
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

      // Desktop channel right-click submenu (ignored gracefully on phones).
      if let Ok(act) = add_menu_action(
         Hook::MenuChannel.into(),
         MenuTarget::Channel,
         &MessageAction {
            row:         UiChoice {
               label:  "Gemini Translate".to_owned(),
               icon:   Some(Icon::Mana("PuzzlePiecePlus".to_owned())),
               danger: false,
            },
            priority:    0,
            conditional: false,
            children:    vec![
               UiChoice {
                  label:  "Автоперевод входящих → Русский".to_owned(),
                  icon:   None,
                  danger: false,
               },
               UiChoice {
                  label:  "Автоперевод исходящих → English".to_owned(),
                  icon:   None,
                  danger: false,
               },
               UiChoice {
                  label:  "Перевести весь чат (последние 30)".to_owned(),
                  icon:   None,
                  danger: false,
               },
            ],
         },
      ) {
         actions.push(act);
      }

      let send_hook = hook_send(Hook::SendIntercept.into());
      let header = mount_header_button();
      let user_panel = add_user_panel(None).ok();

      STATE.with_borrow_mut(|state| {
         state.decorator = Some(decorator);
         state.uses_markup = uses_markup;
         state.subscriptions = subscriptions;
         state.actions = actions;
         state.send_hook = Some(send_hook);
         if let Some((mounted, btn)) = header {
            state.header_mount = Some(mounted);
            state.header_btn = Some(btn);
         }
         state.user_panel = user_panel;
      });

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
      toast("✦ Перевожу на английский…");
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
         Hook::DeferredUpdateCheck => {
            if let Ok(Some(upd)) = check_for_plugin_update(false).await {
               notify(
                  "Gemini Translate",
                  Some(&format!(
                     "Доступно обновление {} — открой панель, чтобы скопировать ссылку",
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
         },
         Hook::ActionTranslate => {
            let record = message_to_record(message);
            let explicit_reply = message.referenced().map(|r| message_to_record(&r));
            translate_message_record(&record, explicit_reply.as_ref(), false).await;
         },
         _ => {},
      }
   }

   async fn menu_action(tag: Hook, child: Option<u32>, target: MenuTarget, id: u64) {
      if !matches!(tag, Hook::MenuChannel) || !matches!(target, MenuTarget::Channel) {
         return;
      }
      match child {
         Some(0) => {
            let enabled = STATE.with_borrow_mut(|s| s.toggle_auto_channel(id));
            if enabled {
               toast("Автоперевод входящих (→ RU): ВКЛ · перевожу чат…");
               defer(Hook::DeferredHistory.into(), id);
            } else {
               toast("Автоперевод входящих (→ RU): ВЫКЛ");
            }
         },
         Some(1) => {
            let enabled = STATE.with_borrow_mut(|s| s.toggle_outgoing_channel(id));
            toast(if enabled {
               "Автоперевод исходящих (→ EN): ВКЛ"
            } else {
               "Автоперевод исходящих (→ EN): ВЫКЛ"
            });
         },
         Some(2) => {
            defer(Hook::DeferredHistory.into(), id);
         },
         _ => {},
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
      if key == "preferredModel"
         && let SettingValue::Text(model) = value
      {
         STATE.with_borrow_mut(|s| s.set_pinned_override(model));
         refresh_dashboard_status();
      }
   }

   async fn setting_pressed(key: String) {
      if key == BTN_OPEN_DASHBOARD {
         open_dashboard_page(None);
      }
   }

   async fn ui_event(tag: Hook, event: UiEvent, place: Place) {
      match (tag, event) {
         (Hook::HeaderButton, UiEvent::Press) => {
            open_dashboard_page(place.channel);
         },
         (Hook::DashboardRoot, UiEvent::Dismissed) => {
            STATE.with_borrow_mut(|s| s.dashboard = None);
         },
         (Hook::ToggleAutoChannel, UiEvent::Toggled(_)) => {
            let cid = STATE.with_borrow(|s| s.dashboard.as_ref().and_then(|d| d.channel_id));
            if let Some(cid) = cid {
               let on = STATE.with_borrow_mut(|s| s.toggle_auto_channel(cid));
               let msg = if on {
                  "● Автоперевод входящих (→ RU) включён · перевожу чат…"
               } else {
                  "Автоперевод входящих выключен"
               };
               refresh_dashboard_status();
               set_dashboard_feedback(msg, if on { Some(COLOR_OK) } else { None });
               toast(msg);
               if on {
                  defer(Hook::DeferredHistory.into(), cid);
               }
            }
         },
         (Hook::ToggleOutgoingChannel, UiEvent::Toggled(_)) => {
            let cid = STATE.with_borrow(|s| s.dashboard.as_ref().and_then(|d| d.channel_id));
            if let Some(cid) = cid {
               let on = STATE.with_borrow_mut(|s| s.toggle_outgoing_channel(cid));
               let msg = if on {
                  "● Автоперевод исходящих (→ EN) включён"
               } else {
                  "Автоперевод исходящих выключен"
               };
               refresh_dashboard_status();
               set_dashboard_feedback(msg, if on { Some(COLOR_OK) } else { None });
               toast(msg);
            }
         },
         (Hook::BtnTranslateChat, UiEvent::Press) => {
            let running = STATE.with_borrow_mut(|s| {
               if let Some(job) = &mut s.history_job {
                  job.cancel_requested = true;
                  true
               } else {
                  false
               }
            });
            if running {
               set_dashboard_feedback("● Останавливаю перевод чата…", Some(COLOR_LOADING));
               sync_activity_indicators();
               toast("Останавливаю перевод чата…");
            } else {
               let cid = STATE
                  .with_borrow(|s| s.dashboard.as_ref().and_then(|d| d.channel_id))
                  .or(place.channel);
               if let Some(cid) = cid {
                  defer(Hook::DeferredHistory.into(), cid);
               } else {
                  toast("Сначала открой текстовый канал.");
               }
            }
         },
         (Hook::SelectModel, UiEvent::Input(val)) => {
            STATE.with_borrow_mut(|s| s.set_pinned_override(val.clone()));
            let msg = if val == AUTO_MODEL_VALUE {
               "● Модель: Auto (лучшая доступная)".to_owned()
            } else {
               format!("● Закреплена модель: {val}")
            };
            refresh_dashboard_status();
            set_dashboard_feedback(&msg, Some(COLOR_OK));
            toast(&msg);
         },
         (Hook::BtnRefreshModels, UiEvent::Press) => {
            handle_refresh_models().await;
            refresh_dashboard_status();
         },
         (Hook::BtnSpeedTest, UiEvent::Press) => {
            handle_speed_test().await;
            refresh_dashboard_status();
         },
         (Hook::BtnResetCooldowns, UiEvent::Press) => {
            handle_reset_cooldowns();
            refresh_dashboard_status();
         },
         (Hook::BtnClearCache, UiEvent::Press) => {
            handle_clear_cache();
            refresh_dashboard_status();
         },
         (Hook::BtnUpdatePlugin, UiEvent::Press) => {
            handle_update_button().await;
            refresh_dashboard_status();
         },
         _ => {},
      }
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
      let msg = "Укажи Gemini API Key в настройках плагина.";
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
      toast("Перевод чата уже запущен.");
      return;
   }

   set_dashboard_feedback("✦ Загружаю сообщения чата…", Some(COLOR_LOADING));
   sync_activity_indicators();

   let path = format!("/channels/{channel_id}/messages?limit={HISTORY_FETCH_LIMIT}");
   let fetched = discord_get(path).await;
   let body = match fetched {
      Ok(resp) if (200..300).contains(&resp.status) => resp.body,
      Ok(resp) => {
         STATE.with_borrow_mut(|s| s.history_job = None);
         sync_activity_indicators();
         let msg = format!("● Не удалось загрузить чат (HTTP {})", resp.status);
         set_dashboard_feedback(&msg, Some(COLOR_ERR));
         toast(&msg);
         return;
      },
      Err(err) => {
         STATE.with_borrow_mut(|s| s.history_job = None);
         sync_activity_indicators();
         let msg = format!("● Ошибка загрузки чата: {err:?}");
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
   // so the messages currently visible at the bottom of the screen translate first!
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
      let msg = "● В последних сообщениях нет новых фраз для перевода";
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
   set_dashboard_feedback(&format!("✦ Перевожу чат: 0 / {total}…"), Some(COLOR_LOADING));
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
         &format!("✦ Перевожу чат: {done} / {total}…"),
         Some(COLOR_LOADING),
      );
      sync_activity_indicators();
   }

   STATE.with_borrow_mut(|s| s.history_job = None);
   sync_activity_indicators();

   let final_msg = if cancelled {
      format!("● Перевод чата остановлен (переведено: {translated_count})")
   } else {
      format!("● Чат переведён: {translated_count} из {total} сообщений")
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
         toast("В этом сообщении нет текста для перевода.");
      }
      return false;
   }

   let already_running = STATE.with_borrow_mut(|s| !s.in_flight_messages.insert(record.id));
   if already_running {
      return false;
   }

   let options = load_current_options();
   // Always show live Blurple loading indicator under the message so the user sees what's in flight.
   STATE.with_borrow_mut(|s| {
      s.set_note(record.id, "✦ Перевожу…".to_owned(), None, NoteTone::Loading);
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
   set_dashboard_feedback("✦ Загружаю модели Gemini…", Some(COLOR_LOADING));
   let res = fetch_and_filter_models(&options, true).await;
   set_refresh_busy(false);
   match res {
      Ok(models) => {
         let top = models.first().map_or("none", |m| m.short_id.as_str());
         let msg = format!("● Загружено {} моделей · топ: {top}", models.len());
         set_dashboard_feedback(&msg, Some(COLOR_OK));
         toast(&msg);
      },
      Err(err) => {
         let msg = format!("● Ошибка обновления: {err}");
         set_dashboard_feedback(&msg, Some(COLOR_ERR));
         toast(&msg);
      },
   }
}

async fn handle_speed_test() {
   let options = load_current_options();
   set_speed_busy(true);
   set_dashboard_feedback("✦ Тестирую скорость Gemini…", Some(COLOR_LOADING));
   let res = run_speed_test(&options).await;
   set_speed_busy(false);
   match res {
      Ok(res) => {
         let msg = format!(
            "● OK · {} · {} мс → {}",
            res.used_model, res.latency_ms, res.translated
         );
         set_dashboard_feedback(&msg, Some(COLOR_OK));
         toast(&msg);
      },
      Err(err) => {
         let msg = format!("● Ошибка теста: {err}");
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
   let msg = "● Кулдауны и лимиты сессии сброшены";
   set_dashboard_feedback(msg, Some(COLOR_OK));
   toast(msg);
}

fn handle_clear_cache() {
   STATE.with_borrow_mut(|state| {
      state.cache.clear();
      state.clear_all_notes();
   });
   let msg = "● Кэш сессии и переводы очищены";
   set_dashboard_feedback(msg, Some(COLOR_OK));
   toast(msg);
}

async fn handle_update_button() {
   if let Some(upd) = STATE.with_borrow(|s| s.update_available.clone()) {
      copy(&upd.wasm_url);
      let msg = format!(
         "● Ссылка на {} скопирована! Вставь в Sunbird → From a URL",
         upd.tag
      );
      set_dashboard_feedback(&msg, Some(COLOR_OK));
      toast(&msg);
      return;
   }

   set_update_busy(true);
   set_dashboard_feedback("✦ Проверяю обновления на GitHub…", Some(COLOR_LOADING));
   let res = check_for_plugin_update(true).await;
   set_update_busy(false);
   match res {
      Ok(Some(upd)) => {
         let msg = format!(
            "● Найдена {} — нажми кнопку выше, чтобы скопировать ссылку",
            upd.tag
         );
         set_dashboard_feedback(&msg, Some(COLOR_LOADING));
         toast(&msg);
      },
      Ok(None) => {
         let msg = format!("● Установлена последняя версия v{}", env!("CARGO_PKG_VERSION"));
         set_dashboard_feedback(&msg, Some(COLOR_OK));
         toast(&msg);
      },
      Err(err) => {
         let msg = format!("● Не удалось проверить обновления: {err}");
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
      format!("{}\n-# ✦ {meta}", res.translated)
   } else {
      format!("{}  [✦ {meta}]", res.translated)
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
