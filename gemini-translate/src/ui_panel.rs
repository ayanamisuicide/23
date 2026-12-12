//! Redesigned cross-platform Sunbird Control Panel (`ui::open_dialog`) and chat header button.

use gemini_translate_core::models::parse_api_keys;
use sunbird_sdk::Slot;

use crate::{
   Hook,
   api::active_top_model_label,
   settings::{AUTO_MODEL_VALUE, PluginOptions},
   state::{DashboardNodes, STATE},
   sunbird::plugin::{
      host::now,
      types::Icon,
      ui::{
         Align, Button, ButtonStyle, Component, Dialog, DialogSize, Mounted, Node, Select,
         SelectEntry, Space, Stack, Text, TextStyle, Toggle, current_place, mount, open_dialog,
         toast,
      },
   },
};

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

fn build_model_select_spec(options: &PluginOptions) -> Select {
   let mut entries = vec![SelectEntry {
      value: AUTO_MODEL_VALUE.to_owned(),
      label: "Auto (Best Available)".to_owned(),
   }];
   STATE.with_borrow(|state| {
      for m in &state.models {
         let label = if m.display_name.is_empty() || m.display_name == m.short_id {
            m.short_id.clone()
         } else {
            format!("{} ({})", m.display_name, m.short_id)
         };
         entries.push(SelectEntry {
            value: m.short_id.clone(),
            label,
         });
      }
   });
   let selected = if options.preferred_model.is_empty() {
      Some(AUTO_MODEL_VALUE.to_owned())
   } else {
      Some(options.preferred_model.clone())
   };
   Select { entries, selected }
}

#[must_use]
pub fn build_status_summary(options: &PluginOptions, channel_id: Option<u64>) -> String {
   let keys = parse_api_keys(&options.api_key, &options.extra_api_keys);
   let top_model = active_top_model_label(options);
   let now_ms = now();

   STATE.with_borrow(|state| {
      let cd_count = state.cooldowns.active_cooldown_count(now_ms);
      let key_status = if keys.is_empty() {
         "No API key set".to_owned()
      } else {
         format!("{} key(s) in pool", keys.len())
      };
      let ch_line = match channel_id {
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
            format!("Channel: in {inc} · out {out}")
         },
         None => format!(
            "Active channels: {} in · {} out",
            state.auto_channels.len(),
            state.outgoing_channels.len()
         ),
      };
      format!(
         "{key_status} · Active: {top_model}\n{ch_line} · {} → {}\nCooldowns: {cd_count} · RAM cache: {} · Overlays: {}",
         options.target_lang,
         options.outgoing_lang,
         state.cache.len(),
         state.notes.len()
      )
   })
}

pub fn load_current_options() -> PluginOptions {
   let pinned = STATE.with_borrow(|s| s.pinned_override.clone());
   PluginOptions::load(pinned.as_deref())
}

pub fn open_dashboard_dialog(channel_override: Option<u64>) {
   let options = load_current_options();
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

   // Section 1: Current Channel toggles
   let (mut auto_toggle, mut outgoing_toggle) = (None, None);
   if let Some(cid) = channel_id {
      let (inc_on, out_on) = STATE.with_borrow(|s| {
         (
            s.auto_channels.contains(&cid),
            s.outgoing_channels.contains(&cid),
         )
      });

      if let Ok(hdr) = Node::create(
         Hook::DashboardStatic.into(),
         &Component::Text(Text {
            value: "This Channel".to_owned(),
            style: TextStyle::Heading,
            color: None,
         }),
      ) {
         root.insert(&hdr, None);
      }

      if let Ok(t) = Node::create(
         Hook::ToggleAutoChannel.into(),
         &Component::Toggle(Toggle {
            label: format!("Auto-translate incoming → {}", options.target_lang),
            on:    inc_on,
         }),
      ) {
         root.insert(&t, None);
         auto_toggle = Some(t);
      }

      if let Ok(t) = Node::create(
         Hook::ToggleOutgoingChannel.into(),
         &Component::Toggle(Toggle {
            label: format!("Auto-translate outgoing → {}", options.outgoing_lang),
            on:    out_on,
         }),
      ) {
         root.insert(&t, None);
         outgoing_toggle = Some(t);
      }

      if let Ok(div) = Node::create(Hook::DashboardStatic.into(), &Component::Divider) {
         root.insert(&div, None);
      }
   }

   // Section 2: Model & Pool status + live Select picker
   if let Ok(hdr) = Node::create(
      Hook::DashboardStatic.into(),
      &Component::Text(Text {
         value: "Engine & Model".to_owned(),
         style: TextStyle::Heading,
         color: None,
      }),
   ) {
      root.insert(&hdr, None);
   }

   let summary = build_status_summary(&options, channel_id);
   let Ok(status_node) = Node::create(
      Hook::DashboardStatus.into(),
      &Component::Text(Text {
         value: summary.clone(),
         style: TextStyle::Muted,
         color: None,
      }),
   ) else {
      return;
   };
   root.insert(&status_node, None);

   let model_select = Node::create_select(
      Hook::SelectModel.into(),
      &build_model_select_spec(&options),
   )
   .ok();
   if let Some(sel) = &model_select {
      root.insert(sel, None);
   }

   // Section 3: Footer diagnostics actions
   let footer = Node::create(
      Hook::DashboardStatic.into(),
      &Component::Row(Stack {
         gap:   Space::Sm,
         align: Align::Center,
         wrap:  true,
      }),
   )
   .ok();

   if let Some(row) = &footer {
      for (hook, label, style) in [
         (Hook::BtnRefreshModels, "Refresh Models", ButtonStyle::Primary),
         (Hook::BtnSpeedTest, "Speed Test", ButtonStyle::Secondary),
         (
            Hook::BtnResetCooldowns,
            "Reset Cooldowns",
            ButtonStyle::Secondary,
         ),
         (Hook::BtnClearCache, "Clear Cache", ButtonStyle::Danger),
      ] {
         if let Ok(btn) = Node::create(
            hook.into(),
            &Component::Button(Button {
               label:    label.to_owned(),
               icon:     None,
               style,
               active:   false,
               disabled: false,
            }),
         ) {
            row.insert(&btn, None);
         }
      }
   }

   let subtitle = Some(format!(
      "v{} · Rust WASM · Discord Phoenix",
      env!("CARGO_PKG_VERSION")
   ));

   match open_dialog(
      &Dialog {
         title: "✦ Gemini Translate".to_owned(),
         subtitle,
         size: DialogSize::Medium,
      },
      &root,
      footer.as_ref(),
   ) {
      Ok(dialog) => {
         STATE.with_borrow_mut(|state| {
            state.dashboard = Some(DashboardNodes {
               _dialog: dialog,
               channel_id,
               status_node,
               auto_toggle,
               outgoing_toggle,
               model_select,
            });
         });
      },
      Err(_) => {
         toast(&summary);
      },
   }
}

pub fn refresh_dashboard_status() {
   let options = load_current_options();
   let channel_id = STATE.with_borrow(|s| s.dashboard.as_ref().and_then(|d| d.channel_id));
   let summary = build_status_summary(&options, channel_id);
   let select_spec = build_model_select_spec(&options);

   STATE.with_borrow(|state| {
      if let Some(dash) = &state.dashboard {
         let _ = dash.status_node.update(&Component::Text(Text {
            value: summary,
            style: TextStyle::Muted,
            color: None,
         }));
         if let (Some(cid), Some(toggle)) = (dash.channel_id, &dash.auto_toggle) {
            let _ = toggle.update(&Component::Toggle(Toggle {
               label: format!("Auto-translate incoming → {}", options.target_lang),
               on:    state.auto_channels.contains(&cid),
            }));
         }
         if let (Some(cid), Some(toggle)) = (dash.channel_id, &dash.outgoing_toggle) {
            let _ = toggle.update(&Component::Toggle(Toggle {
               label: format!("Auto-translate outgoing → {}", options.outgoing_lang),
               on:    state.outgoing_channels.contains(&cid),
            }));
         }
         if let Some(sel) = &dash.model_select {
            let _ = sel.update_select(&select_spec);
         }
      }
   });
}
