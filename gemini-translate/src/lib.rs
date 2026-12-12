//! Gemini Translate v2.1.0 — Lean cross-platform Rust WASM plugin for Discord Phoenix (Sunbird).
//! Runs natively on iOS, Android, Windows, macOS, and Linux from a single `.wasm` component.

mod api;
mod settings;
mod state;
mod ui_panel;

use exports::sunbird::plugin::{messages_handler::Verdict, ui_handler::Event as UiEvent};
use gemini_translate_core::{
   context::{EmbedData, EmbedFieldData, MessageRecord, SnapshotData, extract_message_text},
   json_util::json_str,
   models::parse_api_keys,
   prompt::TranslationDirection,
   should_translate_outgoing,
   text_guard::is_already_in_target_script,
};
use sunbird::plugin::{
   discord_write::{Write, WriteMethod, send as discord_send},
   entities::Message,
   gateway::{Filter, Payload, subscribe},
   host::{current_user, defer},
   json::Value as HostJson,
   log::{Level, write as log_write},
   messages::hook_send,
   settings::Value as SettingValue,
   types::Place,
   ui::{
      Choice as UiChoice, MenuTarget, MessageAction, Piece, Rendered, add_menu_action,
      add_message_action, choose, decorate, toast,
   },
};
use sunbird_sdk::{Decoration, Event};

use crate::{
   api::{TranslationResult, fetch_and_filter_models, run_speed_test, translate_text},
   settings::{AUTO_MODEL_VALUE, BTN_OPEN_DASHBOARD, PluginOptions},
   state::{PendingOutgoing, STATE},
   ui_panel::{
      load_current_options, mount_header_button, open_dashboard_dialog, refresh_dashboard_status,
   },
};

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
   ActionClear,
   // Desktop channel context menu
   MenuChannel,
   // Outgoing send hook + deferred async work
   SendIntercept,
   DeferredOutgoing,
   // Control Panel UI nodes
   HeaderButton,
   DashboardRoot,
   DashboardStatus,
   DashboardStatic,
   ToggleAutoChannel,
   ToggleOutgoingChannel,
   SelectModel,
   BtnRefreshModels,
   BtnSpeedTest,
   BtnResetCooldowns,
   BtnClearCache,
}

struct GeminiTranslate;

#[sunbird_sdk::plugin(
   tags: Hook,
   grants: [gateway, discord_write, http, messages],
   description: "Translate incoming and outgoing Discord messages via Gemini API with key pool rotation, 7-message dialogue context, and smart model selection.",
   version: "2.1.0",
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
               label:  "Translate (Gemini)".to_owned(),
               icon:   None,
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
         Hook::ActionClear.into(),
         &MessageAction {
            row:         UiChoice {
               label:  "Clear Translation".to_owned(),
               icon:   None,
               danger: false,
            },
            priority:    1,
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
               icon:   None,
               danger: false,
            },
            priority:    0,
            conditional: false,
            children:    vec![
               UiChoice {
                  label:  "Toggle Auto-Translate Incoming".to_owned(),
                  icon:   None,
                  danger: false,
               },
               UiChoice {
                  label:  "Toggle Auto-Translate Outgoing".to_owned(),
                  icon:   None,
                  danger: false,
               },
            ],
         },
      ) {
         actions.push(act);
      }

      let send_hook = hook_send(Hook::SendIntercept.into());
      let header_mount = mount_header_button();

      STATE.with_borrow_mut(|state| {
         state.decorator = Some(decorator);
         state.uses_markup = uses_markup;
         state.subscriptions = subscriptions;
         state.actions = actions;
         state.send_hook = Some(send_hook);
         state.header_mount = header_mount;
      });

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

      let options = load_current_options();
      let target_lang = if options.outgoing_lang.trim().is_empty() {
         "English"
      } else {
         options.outgoing_lang.trim()
      };

      if !should_translate_outgoing(&text, target_lang) {
         return Verdict::Keep;
      }

      if parse_api_keys(&options.api_key, &options.extra_api_keys).is_empty() {
         toast("Set Gemini API Key in Settings → Sunbird → Gemini Translate");
         return Verdict::Keep;
      }

      let seq = STATE.with_borrow_mut(|state| {
         let seq = state.next_outgoing_seq;
         state.next_outgoing_seq = state.next_outgoing_seq.wrapping_add(1).max(1);
         state.pending_outgoing.insert(
            seq,
            PendingOutgoing {
               channel_id,
               text,
               target_lang: target_lang.to_owned(),
            },
         );
         seq
      });
      toast("Translating…");
      defer(Hook::DeferredOutgoing.into(), seq);
      Verdict::Drop
   }

   async fn deferred(tag: Hook, id: u64) {
      if !matches!(tag, Hook::DeferredOutgoing) {
         return;
      }
      let Some(pending) = STATE.with_borrow_mut(|s| s.pending_outgoing.remove(&id)) else {
         return;
      };
      process_deferred_outgoing(pending).await;
   }

   fn action_visible(tag: Hook, message: &Message) -> bool {
      match tag {
         Hook::ActionTranslate => {
            let record = message_to_record(message);
            !extract_message_text(&record).text.is_empty()
         },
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
            toast(if enabled {
               "Auto-translate incoming: ON"
            } else {
               "Auto-translate incoming: OFF"
            });
         },
         Some(1) => {
            let enabled = STATE.with_borrow_mut(|s| s.toggle_outgoing_channel(id));
            toast(if enabled {
               "Auto-translate outgoing: ON"
            } else {
               "Auto-translate outgoing: OFF"
            });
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
               let color = if note.is_error {
                  Some(ERROR_COLOR_ARGB)
               } else {
                  None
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
         open_dashboard_dialog(None);
      }
   }

   async fn ui_event(tag: Hook, event: UiEvent, place: Place) {
      match (tag, event) {
         (Hook::HeaderButton, UiEvent::Press) => {
            open_dashboard_dialog(place.channel);
         },
         (Hook::DashboardRoot, UiEvent::Dismissed) => {
            STATE.with_borrow_mut(|s| s.dashboard = None);
         },
         (Hook::ToggleAutoChannel, UiEvent::Toggled(_)) => {
            let cid = STATE.with_borrow(|s| s.dashboard.as_ref().and_then(|d| d.channel_id));
            if let Some(cid) = cid {
               let on = STATE.with_borrow_mut(|s| s.toggle_auto_channel(cid));
               toast(if on {
                  "Auto-translate incoming: ON"
               } else {
                  "Auto-translate incoming: OFF"
               });
               refresh_dashboard_status();
            }
         },
         (Hook::ToggleOutgoingChannel, UiEvent::Toggled(_)) => {
            let cid = STATE.with_borrow(|s| s.dashboard.as_ref().and_then(|d| d.channel_id));
            if let Some(cid) = cid {
               let on = STATE.with_borrow_mut(|s| s.toggle_outgoing_channel(cid));
               toast(if on {
                  "Auto-translate outgoing: ON"
               } else {
                  "Auto-translate outgoing: OFF"
               });
               refresh_dashboard_status();
            }
         },
         (Hook::SelectModel, UiEvent::Input(val)) => {
            STATE.with_borrow_mut(|s| s.set_pinned_override(val.clone()));
            if val == AUTO_MODEL_VALUE {
               toast("Model: Auto (Best Available)");
            } else {
               toast(&format!("Pinned model: {val}"));
            }
            refresh_dashboard_status();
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
         _ => {},
      }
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

   // 1. Outgoing edit translation (cross-platform, including iOS).
   if is_update && is_mine {
      let outgoing_on = STATE.with_borrow(|s| s.outgoing_channels.contains(&record.channel_id));
      let target_lang = if options.outgoing_lang.trim().is_empty() {
         "English"
      } else {
         options.outgoing_lang.trim()
      };
      if outgoing_on && should_translate_outgoing(&record.content, target_lang) {
         let already_ours = STATE.with_borrow(|s| {
            s.translated_edits
               .get(&record.id)
               .is_some_and(|prev| prev == &record.content)
         });
         if !already_ours && !parse_api_keys(&options.api_key, &options.extra_api_keys).is_empty() {
            let ctx = STATE.with_borrow(|s| {
               s.build_context(
                  record.channel_id,
                  Some(record.id),
                  record.reply_to,
                  None,
                  me,
               )
            });
            if let Ok(res) = translate_text(
               &record.content,
               &options,
               Some(target_lang),
               true,
               &ctx.lines,
               ctx.reply_line.as_deref(),
               TranslationDirection::Outgoing,
               false,
            )
            .await
            {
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
            }
         }
      }
      return;
   }

   if is_mine {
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
   let target_lang = if options.target_lang.trim().is_empty() {
      "Russian"
   } else {
      options.target_lang.trim()
   };
   if !is_update && is_already_in_target_script(&extracted.text, target_lang) {
      return;
   }

   let explicit_reply = msg.referenced().map(|r| message_to_record(&r));
   translate_message_record(&record, explicit_reply.as_ref(), true).await;
}

async fn translate_message_record(
   record: &MessageRecord,
   explicit_reply: Option<&MessageRecord>,
   quiet: bool,
) {
   let extracted = extract_message_text(record);
   if extracted.text.is_empty() {
      if !quiet {
         toast("No translatable text in this message.");
      }
      return;
   }

   let already_running = STATE.with_borrow_mut(|s| !s.in_flight_messages.insert(record.id));
   if already_running {
      return;
   }

   let options = load_current_options();
   if !quiet {
      STATE.with_borrow_mut(|s| {
         s.set_note(record.id, "✦ Translating…".to_owned(), false);
      });
   }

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
      None,
      quiet,
      &ctx.lines,
      ctx.reply_line.as_deref(),
      TranslationDirection::Incoming,
      false,
   )
   .await;

   STATE.with_borrow_mut(|s| {
      s.in_flight_messages.remove(&record.id);
   });

   match outcome {
      Ok(res) => {
         if quiet && res.translated.trim().eq_ignore_ascii_case(extracted.text.trim()) {
            return;
         }
         let rendered = format_inline_note(&res, options.show_model_tag);
         STATE.with_borrow_mut(|s| {
            s.set_note(record.id, rendered, false);
         });
      },
      Err(err) => {
         if quiet {
            log_write(
               Level::Warn,
               &format!("gemini-translate: failed for {}: {err}", record.id),
            );
         } else {
            STATE.with_borrow_mut(|s| {
               s.set_note(record.id, format!("Translation failed: {err}"), true);
            });
         }
      },
   }
}

async fn process_deferred_outgoing(pending: PendingOutgoing) {
   let options = load_current_options();
   let ctx = STATE.with_borrow(|s| {
      s.build_context(pending.channel_id, None, None, None, current_user())
   });

   match translate_text(
      &pending.text,
      &options,
      Some(&pending.target_lang),
      true,
      &ctx.lines,
      ctx.reply_line.as_deref(),
      TranslationDirection::Outgoing,
      false,
   )
   .await
   {
      Ok(res) => {
         let mut to_send = clip_discord_message(&res.translated);
         if options.outgoing_confirm {
            let preview = format!(
               "Original:\n{}\n\nTranslation ({} · {}):\n{}",
               pending.text,
               res.target_lang,
               format_meta_badge(&res),
               to_send
            );
            let picked = choose(
               Some("Send Translation?".to_owned()),
               Some(preview),
               vec![
                  UiChoice {
                     label:  "Send Translation".to_owned(),
                     icon:   None,
                     danger: false,
                  },
                  UiChoice {
                     label:  "Send Original".to_owned(),
                     icon:   None,
                     danger: false,
                  },
                  UiChoice {
                     label:  "Cancel".to_owned(),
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
                  toast("Cancelled");
                  return;
               },
            }
         }

         send_channel_message(pending.channel_id, &to_send).await;
      },
      Err(err) => {
         toast(&format!("Outgoing translation failed: {err}"));
         let picked = choose(
            Some("Translation Failed".to_owned()),
            Some(format!("{err}\n\nSend original text instead?")),
            vec![
               UiChoice {
                  label:  "Send Original".to_owned(),
                  icon:   None,
                  danger: false,
               },
               UiChoice {
                  label:  "Cancel".to_owned(),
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
         toast(&format!("Discord rejected message (HTTP {})", resp.status));
      },
      Err(err) => {
         toast(&format!("Failed to send message: {err:?}"));
      },
   }
}

async fn handle_refresh_models() {
   let options = load_current_options();
   toast("Refreshing Gemini models…");
   match fetch_and_filter_models(&options, true).await {
      Ok(models) => {
         let top = models.first().map_or("none", |m| m.short_id.as_str());
         toast(&format!("Loaded {} models (top: {top})", models.len()));
      },
      Err(err) => toast(&format!("Refresh failed: {err}")),
   }
}

async fn handle_speed_test() {
   let options = load_current_options();
   toast("Running speed test…");
   match run_speed_test(&options).await {
      Ok(res) => {
         toast(&format!(
            "OK · {} · {}ms → {}",
            res.used_model, res.latency_ms, res.translated
         ));
      },
      Err(err) => toast(&format!("Speed test failed: {err}")),
   }
}

fn handle_reset_cooldowns() {
   STATE.with_borrow_mut(|state| {
      state.cooldowns.reset_all();
      state.thinking_prefs.clear();
   });
   toast("Cooldowns reset");
}

fn handle_clear_cache() {
   STATE.with_borrow_mut(|state| {
      state.cache.clear();
      state.clear_all_notes();
   });
   toast("Session cache & overlays cleared");
}

fn format_meta_badge(res: &TranslationResult) -> String {
   let short_model = res
      .used_model
      .strip_prefix("gemini-")
      .unwrap_or(&res.used_model);
   if res.cached {
      format!("{short_model} · cached")
   } else {
      format!("{short_model} · {}ms", res.latency_ms)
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
