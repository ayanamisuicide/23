//! Gemini Translate v2.0.0 — Cross-platform Rust WASM plugin for Discord Phoenix (Sunbird).
//! Runs natively on iOS, Android, Windows, macOS, and Linux from a single `.wasm` component.

mod api;
mod settings;
mod state;
mod ui_panel;

use exports::sunbird::plugin::{messages_handler::Verdict, ui_handler::Event as UiEvent};
use gemini_translate_core::{
   context::{EmbedData, EmbedFieldData, MessageRecord, SnapshotData, extract_message_text},
   json_util::{JsonValue, json_str, parse_json},
   models::parse_api_keys,
   outgoing::{OutgoingParseOptions, OutgoingParseResult, parse_outgoing_message},
   prompt::TranslationDirection,
   text_guard::{has_translatable_text, is_already_in_target_script},
};
use sunbird::plugin::{
   commands::{
      Branch, CommandOption, CommandShape, Invocation, OptionKind, OptionValue, Outcome,
      Subcommand, declare_command,
   },
   discord,
   discord_write::{Write, WriteMethod, send as discord_send},
   entities::Message,
   gateway::{Filter, Payload, subscribe},
   host::{current_user, defer},
   json::Value as HostJson,
   log::{Level, write as log_write},
   messages::hook_send,
   types::{Place, Snowflake},
   ui::{
      Choice as UiChoice, MenuTarget, MessageAction, Piece, Rendered, add_menu_action,
      add_message_action, choose, copy, decorate, toast,
   },
};
use sunbird_sdk::{Decoration, Event};

use crate::{
   api::{
      TranslationResult, fetch_and_filter_models, run_speed_test, translate_batch, translate_text,
   },
   settings::{
      BTN_CLEAR_CACHE, BTN_OPEN_DASHBOARD, BTN_REFRESH_MODELS, BTN_RESET_COOLDOWNS, BTN_SPEED_TEST,
      PluginOptions,
   },
   state::{PendingOutgoing, STATE},
   ui_panel::{
      build_status_summary, mount_header_button, open_dashboard_dialog,
      open_translation_result_dialog, refresh_dashboard_status,
   },
};

const ERROR_COLOR_ARGB: u32 = 0xFF_F2_3F_43;
const ACCENT_META_ARGB: u32 = 0xFF_94_9B_A4;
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
   // Desktop channel menu
   MenuChannel,
   // Outgoing send hook + deferred work
   SendIntercept,
   DeferredOutgoing,
   // Slash commands
   CmdTr,
   CmdGt,
   // UI nodes
   HeaderButton,
   DashboardRoot,
   DashboardStatus,
   DashboardStatic,
   ToggleAutoChannel,
   ToggleOutgoingChannel,
   BtnTranslateHistory,
   BtnRefreshModels,
   BtnSpeedTest,
   BtnResetCooldowns,
   BtnClearCache,
   ResultRoot,
   BtnCopyResult,
}

struct GeminiTranslate;

#[sunbird_sdk::plugin(
   tags: Hook,
   grants: [gateway, discord_write, http, messages],
   description: "Translate incoming and outgoing Discord messages via Gemini API with key pool rotation, 7-message dialogue context, and smart model selection.",
   version: "2.0.0",
   author: "ayanami",
)]
impl Plugin for GeminiTranslate {
   async fn init() -> Result<(), String> {
      PluginOptions::define();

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
               UiChoice {
                  label:  "Translate Last 20 Messages".to_owned(),
                  icon:   None,
                  danger: false,
               },
            ],
         },
      ) {
         actions.push(act);
      }

      let mut commands = Vec::new();
      if let Ok(cmd) = register_tr_command() {
         commands.push(cmd);
      }
      if let Ok(cmd) = register_gt_command() {
         commands.push(cmd);
      }

      let send_hook = hook_send(Hook::SendIntercept.into());
      let header_mount = mount_header_button();

      STATE.with_borrow_mut(|state| {
         state.hydrate();
         state.decorator = Some(decorator);
         state.uses_markup = uses_markup;
         state.subscriptions = subscriptions;
         state.actions = actions;
         state.commands = commands;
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
      let options = PluginOptions::load();
      let channel_enabled = STATE.with_borrow(|s| s.outgoing_channels.contains(&channel_id));

      match parse_outgoing_message(
         &text,
         &OutgoingParseOptions {
            channel_enabled,
            prefix_enabled: options.outgoing_prefix_enabled,
            outgoing_lang: &options.outgoing_lang,
         },
      ) {
         OutgoingParseResult::Passthrough(_) => Verdict::Keep,
         OutgoingParseResult::Raw(stripped) => Verdict::Replace(stripped),
         OutgoingParseResult::Translate {
            text: body,
            target_lang,
            ..
         } => {
            if parse_api_keys(&options.api_key, &options.extra_api_keys).is_empty() {
               toast("Gemini API Key is not set in Settings → Sunbird → Gemini Translate");
               return Verdict::Keep;
            }
            let seq = STATE.with_borrow_mut(|state| {
               let seq = state.next_outgoing_seq;
               state.next_outgoing_seq = state.next_outgoing_seq.wrapping_add(1).max(1);
               state.pending_outgoing.insert(
                  seq,
                  PendingOutgoing {
                     channel_id,
                     text: body,
                     target_lang,
                  },
               );
               seq
            });
            toast("Translating message…");
            defer(Hook::DeferredOutgoing.into(), seq);
            Verdict::Drop
         },
      }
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
         Hook::ActionClear => message.id().is_some_and(|id| STATE.with_borrow(|s| s.has_note(id))),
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
               "Auto-translate incoming: ON for channel"
            } else {
               "Auto-translate incoming: OFF for channel"
            });
         },
         Some(1) => {
            let enabled = STATE.with_borrow_mut(|s| s.toggle_outgoing_channel(id));
            toast(if enabled {
               "Auto-translate outgoing: ON for channel"
            } else {
               "Auto-translate outgoing: OFF for channel"
            });
         },
         Some(2) => {
            translate_channel_history(id, 20).await;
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

   async fn invoked(tag: Hook, invocation: Invocation, place: Place) -> Outcome {
      match tag {
         Hook::CmdTr => handle_tr_command(invocation, place).await,
         Hook::CmdGt => handle_gt_command(invocation, place).await,
         _ => Outcome::None,
      }
   }

   async fn setting_pressed(key: String) {
      match key.as_str() {
         BTN_OPEN_DASHBOARD => open_dashboard_dialog(None),
         BTN_REFRESH_MODELS => handle_refresh_models().await,
         BTN_SPEED_TEST => handle_speed_test().await,
         BTN_RESET_COOLDOWNS => handle_reset_cooldowns(),
         BTN_CLEAR_CACHE => handle_clear_cache(),
         _ => {},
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
         (Hook::ResultRoot, UiEvent::Dismissed) => {
            STATE.with_borrow_mut(|s| s.result_dialog = None);
         },
         (Hook::BtnCopyResult, UiEvent::Press) => {
            let text = STATE.with_borrow(|s| s.last_tr_result.clone());
            if !text.is_empty() {
               copy(&text);
               toast("Translation copied");
            }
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
         (Hook::BtnTranslateHistory, UiEvent::Press) => {
            let cid = STATE.with_borrow(|s| s.dashboard.as_ref().and_then(|d| d.channel_id));
            STATE.with_borrow_mut(|s| s.dashboard = None);
            if let Some(cid) = cid {
               translate_channel_history(cid, 20).await;
            }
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

fn register_tr_command() -> Result<sunbird::plugin::commands::Command, sunbird::plugin::commands::DeclareError> {
   declare_command(
      Hook::CmdTr.into(),
      "tr",
      "Translate text with Gemini API",
      None,
      &CommandShape::Options(vec![
         CommandOption {
            name:          "text".to_owned(),
            description:   "Text to translate".to_owned(),
            kind:          OptionKind::Text,
            required:      true,
            choices:       vec![],
            min_value:     None,
            max_value:     None,
            min_length:    Some(1),
            max_length:    Some(2000),
            channel_types: vec![],
            autocomplete:  false,
         },
         CommandOption {
            name:          "lang".to_owned(),
            description:   "Target language (optional, defaults to Outgoing Language)".to_owned(),
            kind:          OptionKind::Text,
            required:      false,
            choices:       vec![],
            min_value:     None,
            max_value:     None,
            min_length:    None,
            max_length:    Some(64),
            channel_types: vec![],
            autocomplete:  false,
         },
         CommandOption {
            name:          "send".to_owned(),
            description:   "Send the translated message directly to this channel".to_owned(),
            kind:          OptionKind::Boolean,
            required:      false,
            choices:       vec![],
            min_value:     None,
            max_value:     None,
            min_length:    None,
            max_length:    None,
            channel_types: vec![],
            autocomplete:  false,
         },
      ]),
   )
}

fn register_gt_command() -> Result<sunbird::plugin::commands::Command, sunbird::plugin::commands::DeclareError> {
   declare_command(
      Hook::CmdGt.into(),
      "gt",
      "Gemini Translate controls (auto, out, history, status, refresh, clear)",
      None,
      &CommandShape::Subcommands(vec![
         Branch::Subcommand(Subcommand {
            name:        "auto".to_owned(),
            description: "Toggle auto-translate for incoming messages in this channel".to_owned(),
            options:     vec![],
         }),
         Branch::Subcommand(Subcommand {
            name:        "out".to_owned(),
            description: "Toggle auto-translate for outgoing messages in this channel".to_owned(),
            options:     vec![],
         }),
         Branch::Subcommand(Subcommand {
            name:        "history".to_owned(),
            description: "Batch-translate recent messages in this channel".to_owned(),
            options:     vec![CommandOption {
               name:          "count".to_owned(),
               description:   "Number of messages to translate (1-50, default 20)".to_owned(),
               kind:          OptionKind::Integer,
               required:      false,
               choices:       vec![],
               min_value:     Some(1.0),
               max_value:     Some(50.0),
               min_length:    None,
               max_length:    None,
               channel_types: vec![],
               autocomplete:  false,
            }],
         }),
         Branch::Subcommand(Subcommand {
            name:        "status".to_owned(),
            description: "Open the Gemini Translate Control Panel & quota status".to_owned(),
            options:     vec![],
         }),
         Branch::Subcommand(Subcommand {
            name:        "refresh".to_owned(),
            description: "Refresh available Gemini models and reset cooldowns".to_owned(),
            options:     vec![],
         }),
         Branch::Subcommand(Subcommand {
            name:        "clear".to_owned(),
            description: "Clear translation cache and active inline overlays".to_owned(),
            options:     vec![],
         }),
      ]),
   )
}

async fn handle_tr_command(invocation: Invocation, place: Place) -> Outcome {
   let mut text = String::new();
   let mut lang: Option<String> = None;
   let mut should_send = false;

   for arg in invocation.arguments {
      match (arg.name.as_str(), arg.value) {
         ("text", OptionValue::Text(v)) => text = v,
         ("lang", OptionValue::Text(v)) => lang = Some(v),
         ("send", OptionValue::Boolean(v)) => should_send = v,
         _ => {},
      }
   }

   let trimmed = text.trim();
   if trimmed.is_empty() {
      return Outcome::Reply("Nothing to translate.".to_owned());
   }

   let options = PluginOptions::load();
   let target_lang = lang
      .as_deref()
      .map(str::trim)
      .filter(|s| !s.is_empty())
      .unwrap_or_else(|| {
         if options.outgoing_lang.trim().is_empty() {
            "English"
         } else {
            options.outgoing_lang.trim()
         }
      });

   let ctx = place
      .channel
      .map(|cid| STATE.with_borrow(|s| s.build_context(cid, None, None, None, current_user())))
      .unwrap_or_default();

   match translate_text(
      trimmed,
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
      Ok(res) => {
         if should_send {
            let final_text = clip_discord_message(&res.translated);
            if let Some(cid) = place.channel {
               STATE.with_borrow_mut(|s| s.remember_sent_content(cid, final_text.clone()));
            }
            Outcome::Send(final_text)
         } else {
            if options.auto_copy {
               copy(&res.translated);
            }
            let meta = format_meta_badge(&res);
            open_translation_result_dialog(
               &format!("Translated → {}", res.target_lang),
               &meta,
               &res.translated,
            );
            Outcome::None
         }
      },
      Err(err) => Outcome::Reply(format!("Gemini Translate error: {err}")),
   }
}

async fn handle_gt_command(invocation: Invocation, place: Place) -> Outcome {
   let sub = invocation
      .path
      .first()
      .map(String::as_str)
      .unwrap_or("status");

   match sub {
      "auto" => {
         let Some(cid) = place.channel else {
            return Outcome::Reply("Open a channel first.".to_owned());
         };
         let enabled = STATE.with_borrow_mut(|s| s.toggle_auto_channel(cid));
         Outcome::Reply(if enabled {
            "Auto-translate incoming: ON for this channel.".to_owned()
         } else {
            "Auto-translate incoming: OFF for this channel.".to_owned()
         })
      },
      "out" => {
         let Some(cid) = place.channel else {
            return Outcome::Reply("Open a channel first.".to_owned());
         };
         let enabled = STATE.with_borrow_mut(|s| s.toggle_outgoing_channel(cid));
         Outcome::Reply(if enabled {
            "Auto-translate outgoing: ON for this channel.".to_owned()
         } else {
            "Auto-translate outgoing: OFF for this channel.".to_owned()
         })
      },
      "history" => {
         let Some(cid) = place.channel else {
            return Outcome::Reply("Open a channel first.".to_owned());
         };
         let mut count = 20usize;
         for arg in invocation.arguments {
            if arg.name == "count" {
               if let OptionValue::Integer(n) = arg.value {
                  count = n.clamp(1, 50) as usize;
               }
            }
         }
         translate_channel_history(cid, count).await;
         Outcome::None
      },
      "status" => {
         open_dashboard_dialog(place.channel);
         let options = PluginOptions::load();
         let summary = build_status_summary(&options, place.channel);
         Outcome::Reply(summary)
      },
      "refresh" => {
         handle_refresh_models().await;
         Outcome::None
      },
      "clear" => {
         handle_clear_cache();
         Outcome::Reply("Translation cache and overlays cleared.".to_owned())
      },
      _ => Outcome::Reply(
         "Usage: /gt auto | out | history [count] | status | refresh | clear".to_owned(),
      ),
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

   let options = PluginOptions::load();
   let me = current_user();
   let is_mine = me.is_some() && record.author_id == me;

   // 1. Outgoing edit translation (cross-platform, works on iOS too!).
   if is_update && is_mine {
      let outgoing_on = STATE.with_borrow(|s| s.outgoing_channels.contains(&record.channel_id));
      if outgoing_on && !record.content.trim().is_empty() {
         let already_ours = STATE.with_borrow(|s| {
            s.translated_edits
               .get(&record.id)
               .is_some_and(|prev| prev == &record.content)
         });
         if !already_ours {
            let parsed = parse_outgoing_message(
               &record.content,
               &OutgoingParseOptions {
                  channel_enabled: true,
                  prefix_enabled:  options.outgoing_prefix_enabled,
                  outgoing_lang:   &options.outgoing_lang,
               },
            );
            if let OutgoingParseResult::Translate {
               text, target_lang, ..
            } = parsed
            {
               if !parse_api_keys(&options.api_key, &options.extra_api_keys).is_empty() {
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
                     &text,
                     &options,
                     Some(&target_lang),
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
         }
      }
      return;
   }

   // Skip our own newly sent messages in incoming auto-translate.
   if is_mine {
      STATE.with_borrow_mut(|s| {
         let _ = s.take_sent_content_match(record.channel_id, &record.content);
      });
      return;
   }

   let is_bot = msg.author().is_some_and(|u| u.bot());
   if options.skip_bot_messages && is_bot {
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

   let options = PluginOptions::load();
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
         if !quiet && options.auto_copy {
            copy(&res.translated);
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
   let options = PluginOptions::load();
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
         // Offer fallback to send original text so the user never loses their message.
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
   STATE.with_borrow_mut(|s| {
      s.remember_sent_content(channel_id, content.to_owned());
   });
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

async fn translate_channel_history(channel_id: u64, limit: usize) {
   let options = PluginOptions::load();
   if parse_api_keys(&options.api_key, &options.extra_api_keys).is_empty() {
      toast("Set Gemini API Key in Settings first.");
      return;
   }

   toast(&format!("Translating last {limit} messages…"));

   let resp = match discord::get(format!("/channels/{channel_id}/messages?limit={limit}")).await {
      Ok(r) if (200..300).contains(&r.status) => r,
      Ok(r) => {
         toast(&format!("Failed to load channel history (HTTP {})", r.status));
         return;
      },
      Err(err) => {
         toast(&format!("Failed to load channel history: {err:?}"));
         return;
      },
   };

   let Some(JsonValue::Array(raw_messages)) = parse_json(&resp.body) else {
      toast("Could not parse channel history.");
      return;
   };

   let me = current_user();
   let mut items: Vec<(u64, String)> = Vec::new();

   // Discord returns newest first; reverse to chronological order for better batch context.
   for raw in raw_messages.iter().rev() {
      let record = json_to_message_record(raw, channel_id);
      if record.id == 0 {
         continue;
      }
      STATE.with_borrow_mut(|s| s.record_message(record.clone()));

      if me.is_some() && record.author_id == me {
         continue;
      }
      let is_bot = raw
         .get("author")
         .and_then(|a| a.get("bot"))
         .and_then(JsonValue::as_bool)
         .unwrap_or(false);
      if options.skip_bot_messages && is_bot {
         continue;
      }
      let extracted = extract_message_text(&record);
      if !extracted.text.is_empty() && has_translatable_text(&extracted.text) {
         items.push((record.id, extracted.text));
      }
   }

   let target_lang = if options.target_lang.trim().is_empty() {
      "Russian"
   } else {
      options.target_lang.trim()
   };

   match translate_batch(&items, &options, target_lang).await {
      Ok(map) => {
         let count = map.len();
         STATE.with_borrow_mut(|state| {
            for (id, res) in map {
               let rendered = format_inline_note(&res, options.show_model_tag);
               state.set_note(id, rendered, false);
            }
         });
         toast(&format!("Translated {count} message(s)"));
      },
      Err(err) => {
         toast(&format!("History translation failed: {err}"));
      },
   }
}

async fn handle_refresh_models() {
   let options = PluginOptions::load();
   toast("Refreshing Gemini models…");
   match fetch_and_filter_models(&options, true).await {
      Ok(models) => {
         let top = models
            .first()
            .map_or("none", |m| m.short_id.as_str());
         toast(&format!("Loaded {} models (top: {top})", models.len()));
      },
      Err(err) => toast(&format!("Refresh failed: {err}")),
   }
}

async fn handle_speed_test() {
   let options = PluginOptions::load();
   toast("Running Gemini speed test…");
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
      state.quota.reset_all_cooldowns();
      state.thinking_prefs.clear();
      state.persist_quota();
   });
   toast("Model cooldowns and quota flags reset");
}

fn handle_clear_cache() {
   STATE.with_borrow_mut(|state| {
      state.cache.clear();
      state.persist_cache();
      state.clear_all_notes();
   });
   toast("Translation cache cleared");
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
   let _ = ACCENT_META_ARGB;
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
   let mut chars = text.chars();
   let clipped: String = chars.by_ref().take(DISCORD_MAX_MESSAGE_LEN).collect();
   clipped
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
      let title = item
         .get("title")
         .and_then(|v| v.text())
         .unwrap_or_default();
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

fn json_to_message_record(val: &JsonValue, fallback_channel: Snowflake) -> MessageRecord {
   let id = val.get("id").and_then(JsonValue::as_u64).unwrap_or(0);
   let channel_id = val
      .get("channel_id")
      .and_then(JsonValue::as_u64)
      .unwrap_or(fallback_channel);
   let author_id = val
      .get("author")
      .and_then(|a| a.get("id"))
      .and_then(JsonValue::as_u64);
   let author_name = val
      .get("author")
      .and_then(|a| {
         a.get("global_name")
            .and_then(JsonValue::as_str)
            .or_else(|| a.get("username").and_then(JsonValue::as_str))
      })
      .unwrap_or("User")
      .to_owned();
   let content = val
      .get("content")
      .and_then(JsonValue::as_str)
      .unwrap_or_default()
      .to_owned();
   let reply_to = val
      .get("message_reference")
      .and_then(|r| r.get("message_id"))
      .and_then(JsonValue::as_u64);

   let embeds = extract_embeds_from_json(val);
   let mut snapshots = Vec::new();
   if let Some(snaps) = val.get("message_snapshots").and_then(JsonValue::as_array) {
      for s in snaps {
         if let Some(inner) = s.get("message") {
            snapshots.push(SnapshotData {
               content: inner
                  .get("content")
                  .and_then(JsonValue::as_str)
                  .unwrap_or_default()
                  .to_owned(),
               embeds:  extract_embeds_from_json(inner),
            });
         }
      }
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

fn extract_embeds_from_json(val: &JsonValue) -> Vec<EmbedData> {
   let Some(arr) = val.get("embeds").and_then(JsonValue::as_array) else {
      return Vec::new();
   };
   let mut out = Vec::new();
   for item in arr {
      let title = item
         .get("title")
         .and_then(JsonValue::as_str)
         .unwrap_or_default()
         .to_owned();
      let description = item
         .get("description")
         .and_then(JsonValue::as_str)
         .unwrap_or_default()
         .to_owned();
      let footer = item
         .get("footer")
         .and_then(|f| f.get("text"))
         .and_then(JsonValue::as_str)
         .unwrap_or_default()
         .to_owned();
      let mut fields = Vec::new();
      if let Some(farr) = item.get("fields").and_then(JsonValue::as_array) {
         for f in farr {
            fields.push(EmbedFieldData {
               name:  f
                  .get("name")
                  .and_then(JsonValue::as_str)
                  .unwrap_or_default()
                  .to_owned(),
               value: f
                  .get("value")
                  .and_then(JsonValue::as_str)
                  .unwrap_or_default()
                  .to_owned(),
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
