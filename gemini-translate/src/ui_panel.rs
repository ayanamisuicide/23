//! Native cross-platform Sunbird UI dialogs (Control Panel & Translation Viewer)
//! and header button mount.

use gemini_translate_core::{
   models::parse_api_keys,
   quota::{format_duration_ms, format_usage_badge, get_ms_until_pacific_midnight},
};

use crate::{
   Hook,
   api::active_top_model_label,
   settings::PluginOptions,
   state::{DashboardNodes, STATE},
   sunbird::plugin::{
      host::now,
      types::Icon,
      ui::{
         Align, Button, ButtonStyle, Component, Dialog, DialogSize, Mounted, Node, Space, Stack,
         Text, TextStyle, Toggle, current_place, mount, open_dialog, toast,
      },
   },
};
use sunbird_sdk::Slot;

const HEADER_ICON_SVG: &str = r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>"#;

pub fn mount_header_button() -> Option<Mounted> {
   let btn = Node::create(
      Hook::HeaderButton.into(),
      &Component::Button(Button {
         label:    "Gemini Translate".to_owned(),
         icon:     Some(Icon::Svg(HEADER_ICON_SVG.to_owned())),
         style:    ButtonStyle::Icon,
         active:   false,
         disabled: false,
      }),
   )
   .ok()?;

   mount(Slot::HeaderActions.name(), &btn).ok()
}

#[must_use]
pub fn build_status_summary(options: &PluginOptions, channel_id: Option<u64>) -> String {
   let keys = parse_api_keys(&options.api_key, &options.extra_api_keys);
   let top_model = active_top_model_label(options);
   let now_ms = now();
   let reset_in = format_duration_ms(get_ms_until_pacific_midnight(now_ms));

   STATE.with_borrow_mut(|state| {
      let used_total = state.quota.total_used_today(now_ms);
      let top_used = if state.models.is_empty() {
         0
      } else {
         state.quota.model_used_today(&top_model, now_ms)
      };
      let badge = format_usage_badge(&top_model, top_used);
      let model_line = if badge.is_empty() {
         top_model.clone()
      } else {
         format!("{top_model} ({badge})")
      };
      let ch_status = match channel_id {
         Some(cid) => {
            let inc = if state.auto_channels.contains(&cid) {
               "ON"
            } else {
               "OFF"
            };
            let out = if state.outgoing_channels.contains(&cid) {
               "ON"
            } else {
               "OFF"
            };
            format!(
               "Channel: incoming {inc} · outgoing {out}\nLanguages: in → {} | out → {}",
               options.target_lang, options.outgoing_lang
            )
         },
         None => format!(
            "Auto channels: {} in · {} out\nLanguages: in → {} | out → {}",
            state.auto_channels.len(),
            state.outgoing_channels.len(),
            options.target_lang,
            options.outgoing_lang
         ),
      };
      format!(
         "{ch_status}\nAPI Keys: {} · Top model: {model_line}\nRequests today: {used_total} · Reset in {reset_in}\nCache: {} entries · Active overlays: {}",
         keys.len(),
         state.cache.len(),
         state.notes.len()
      )
   })
}

pub fn open_dashboard_dialog(channel_override: Option<u64>) {
   let options = PluginOptions::load();
   let channel_id = channel_override.or_else(|| current_place().channel);

   let Ok(root) = Node::create(
      Hook::DashboardRoot.into(),
      &Component::Column(Stack {
         gap:   Space::Md,
         align: Align::Stretch,
         wrap:  false,
      }),
   ) else {
      toast("Unable to open Control Panel on this build.");
      return;
   };

   let summary = build_status_summary(&options, channel_id);
   let Ok(status_node) = Node::create(
      Hook::DashboardStatus.into(),
      &Component::Text(Text {
         value: summary.clone(),
         style: TextStyle::Body,
         color: None,
      }),
   ) else {
      return;
   };
   root.insert(&status_node, None);

   let (mut auto_toggle, mut outgoing_toggle) = (None, None);

   if let Some(cid) = channel_id {
      let (inc_on, out_on) = STATE.with_borrow(|s| {
         (
            s.auto_channels.contains(&cid),
            s.outgoing_channels.contains(&cid),
         )
      });

      if let Ok(div) = Node::create(Hook::DashboardStatic.into(), &Component::Divider) {
         root.insert(&div, None);
      }

      if let Ok(t) = Node::create(
         Hook::ToggleAutoChannel.into(),
         &Component::Toggle(Toggle {
            label: format!("Auto-translate incoming (→ {})", options.target_lang),
            on:    inc_on,
         }),
      ) {
         root.insert(&t, None);
         auto_toggle = Some(t);
      }

      if let Ok(t) = Node::create(
         Hook::ToggleOutgoingChannel.into(),
         &Component::Toggle(Toggle {
            label: format!("Auto-translate outgoing (→ {})", options.outgoing_lang),
            on:    out_on,
         }),
      ) {
         root.insert(&t, None);
         outgoing_toggle = Some(t);
      }

      if let Ok(btn_hist) = Node::create(
         Hook::BtnTranslateHistory.into(),
         &Component::Button(Button {
            label:    "Translate Last 20 Messages".to_owned(),
            icon:     None,
            style:    ButtonStyle::Primary,
            active:   false,
            disabled: false,
         }),
      ) {
         root.insert(&btn_hist, None);
      }
   }

   if let Ok(div) = Node::create(Hook::DashboardStatic.into(), &Component::Divider) {
      root.insert(&div, None);
   }

   if let Ok(row1) = Node::create(
      Hook::DashboardStatic.into(),
      &Component::Row(Stack {
         gap:   Space::Sm,
         align: Align::Center,
         wrap:  true,
      }),
   ) {
      if let Ok(btn) = Node::create(
         Hook::BtnRefreshModels.into(),
         &Component::Button(Button {
            label:    "Refresh Models".to_owned(),
            icon:     None,
            style:    ButtonStyle::Secondary,
            active:   false,
            disabled: false,
         }),
      ) {
         row1.insert(&btn, None);
      }
      if let Ok(btn) = Node::create(
         Hook::BtnSpeedTest.into(),
         &Component::Button(Button {
            label:    "Speed Test".to_owned(),
            icon:     None,
            style:    ButtonStyle::Secondary,
            active:   false,
            disabled: false,
         }),
      ) {
         row1.insert(&btn, None);
      }
      if let Ok(btn) = Node::create(
         Hook::BtnResetCooldowns.into(),
         &Component::Button(Button {
            label:    "Reset Cooldowns".to_owned(),
            icon:     None,
            style:    ButtonStyle::Secondary,
            active:   false,
            disabled: false,
         }),
      ) {
         row1.insert(&btn, None);
      }
      if let Ok(btn) = Node::create(
         Hook::BtnClearCache.into(),
         &Component::Button(Button {
            label:    "Clear Cache".to_owned(),
            icon:     None,
            style:    ButtonStyle::Danger,
            active:   false,
            disabled: false,
         }),
      ) {
         row1.insert(&btn, None);
      }
      root.insert(&row1, None);
   }

   let subtitle = Some(format!(
      "v{} · Rust WASM · Sunbird Cross-Platform",
      env!("CARGO_PKG_VERSION")
   ));

   match open_dialog(
      &Dialog {
         title: "Gemini Translate".to_owned(),
         subtitle,
         size: DialogSize::Medium,
      },
      &root,
      None,
   ) {
      Ok(dialog) => {
         STATE.with_borrow_mut(|state| {
            state.dashboard = Some(DashboardNodes {
               _dialog: dialog,
               channel_id,
               status_node,
               auto_toggle,
               outgoing_toggle,
            });
         });
      },
      Err(_) => {
         toast(&summary);
      },
   }
}

pub fn refresh_dashboard_status() {
   let options = PluginOptions::load();
   let channel_id = STATE.with_borrow(|s| s.dashboard.as_ref().and_then(|d| d.channel_id));
   let summary = build_status_summary(&options, channel_id);
   STATE.with_borrow(|state| {
      if let Some(dash) = &state.dashboard {
         let _ = dash.status_node.update(&Component::Text(Text {
            value: summary,
            style: TextStyle::Body,
            color: None,
         }));
         if let (Some(cid), Some(toggle)) = (dash.channel_id, &dash.auto_toggle) {
            let _ = toggle.update(&Component::Toggle(Toggle {
               label: format!("Auto-translate incoming (→ {})", options.target_lang),
               on:    state.auto_channels.contains(&cid),
            }));
         }
         if let (Some(cid), Some(toggle)) = (dash.channel_id, &dash.outgoing_toggle) {
            let _ = toggle.update(&Component::Toggle(Toggle {
               label: format!("Auto-translate outgoing (→ {})", options.outgoing_lang),
               on:    state.outgoing_channels.contains(&cid),
            }));
         }
      }
   });
}

pub fn open_translation_result_dialog(title: &str, subtitle: &str, translated: &str) {
   STATE.with_borrow_mut(|state| {
      state.last_tr_result = translated.to_owned();
   });

   let Ok(root) = Node::create(
      Hook::ResultRoot.into(),
      &Component::Column(Stack {
         gap:   Space::Md,
         align: Align::Stretch,
         wrap:  false,
      }),
   ) else {
      toast(translated);
      return;
   };

   if let Ok(txt) = Node::create(
      Hook::DashboardStatic.into(),
      &Component::Text(Text {
         value: translated.to_owned(),
         style: TextStyle::Body,
         color: None,
      }),
   ) {
      root.insert(&txt, None);
   }

   let footer = Node::create(
      Hook::BtnCopyResult.into(),
      &Component::Button(Button {
         label:    "Copy Translation".to_owned(),
         icon:     None,
         style:    ButtonStyle::Primary,
         active:   false,
         disabled: false,
      }),
   )
   .ok();

   if let Ok(mounted) = open_dialog(
      &Dialog {
         title:    title.to_owned(),
         subtitle: Some(subtitle.to_owned()),
         size:     DialogSize::Medium,
      },
      &root,
      footer.as_ref(),
   ) {
      STATE.with_borrow_mut(|state| {
         state.result_dialog = Some(mounted);
      });
   } else {
      toast(translated);
   }
}
