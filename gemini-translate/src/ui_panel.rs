//! Native iOS-first Sunbird UI (`ui::open_page`) and Retina chat header button.

use gemini_translate_core::models::parse_api_keys;
use sunbird_sdk::Slot;

use crate::{
   Hook,
   api::active_top_model_label,
   settings::{AUTO_MODEL_VALUE, PluginOptions},
   state::{DashboardNodes, STATE, ToggleNode},
   sunbird::plugin::{
      host::now,
      types::Icon,
      ui::{
         Align, Button, ButtonStyle, Checkbox, Component, Image, Mounted, Node, Scroll, Select,
         SelectEntry, Space, Stack, Text, TextStyle, Toggle, current_place, mount, open_page,
         toast,
      },
   },
};

const HEADER_ICON_URL: &str = "https://raw.githubusercontent.com/ayanamisuicide/23/dev/assets/icon-header.png";
const BANNER_URL: &str = "https://raw.githubusercontent.com/ayanamisuicide/23/dev/assets/banner.png";

const LABEL_AUTO_INCOMING: &str = "Автоперевод входящих → Русский";
const LABEL_AUTO_OUTGOING: &str = "Автоперевод исходящих → English";

pub const COLOR_OK: u32 = 0x23_A5_5A;
pub const COLOR_WARN: u32 = 0xF0_B2_32;
pub const COLOR_ERR: u32 = 0xF2_3F_43;
pub const COLOR_LOADING: u32 = 0x8B_9B_FF;

pub fn mount_header_button() -> Option<Mounted> {
   let btn = Node::create(
      Hook::HeaderButton.into(),
      &Component::Button(Button {
         label:    "Gemini Translate".to_owned(),
         icon:     Some(Icon::Url(HEADER_ICON_URL.to_owned())),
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
      label: "✦ Auto (лучшая доступная)".to_owned(),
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

fn build_status_badge(options: &PluginOptions) -> (String, u32) {
   let keys = parse_api_keys(&options.api_key, &options.extra_api_keys);
   if keys.is_empty() {
      return (
         "● Нужен Gemini API Key в настройках плагина".to_owned(),
         COLOR_WARN,
      );
   }
   if let Some(upd) = STATE.with_borrow(|s| s.update_available.clone()) {
      return (
         format!("● Доступно обновление {}  ·  Входящие → RU  ·  Исходящие → EN", upd.tag),
         COLOR_LOADING,
      );
   }
   (
      "● Готов  ·  Входящие → RU  ·  Исходящие → EN".to_owned(),
      COLOR_OK,
   )
}

#[must_use]
pub fn build_status_summary(options: &PluginOptions, channel_id: Option<u64>) -> String {
   let keys = parse_api_keys(&options.api_key, &options.extra_api_keys);
   let top_model = active_top_model_label(options);
   let now_ms = now();

   STATE.with_borrow(|state| {
      let cd_count = state.cooldowns.active_cooldown_count(now_ms);
      let key_status = if keys.is_empty() {
         "не задан".to_owned()
      } else {
         format!("{} в пуле", keys.len())
      };
      let ch_line = match channel_id {
         Some(cid) => {
            let inc = if state.auto_channels.contains(&cid) {
               "ВКЛ"
            } else {
               "ВЫКЛ"
            };
            let out = if state.outgoing_channels.contains(&cid) {
               "ВКЛ"
            } else {
               "ВЫКЛ"
            };
            format!("Канал:    входящие {inc} · исходящие {out}")
         },
         None => format!(
            "Каналы:   {} входящих · {} исходящих",
            state.auto_channels.len(),
            state.outgoing_channels.len()
         ),
      };
      format!(
         "Ключи:    {key_status}\nМодель:   {top_model}\n{ch_line}\nКэш RAM:  {} · Переводов: {} · Лимиты: {cd_count}",
         state.cache.len(),
         state.notes.len()
      )
   })
}

pub fn load_current_options() -> PluginOptions {
   let pinned = STATE.with_borrow(|s| s.pinned_override.clone());
   PluginOptions::load(pinned.as_deref())
}

fn create_toggle_node(tag: Hook, label: &str, on: bool) -> Option<ToggleNode> {
   if let Ok(cb) = Node::create_checkbox(
      tag.into(),
      &Checkbox {
         label:   label.to_owned(),
         checked: on,
      },
   ) {
      return Some(ToggleNode::Checkbox(cb));
   }
   Node::create(
      tag.into(),
      &Component::Toggle(Toggle {
         label: label.to_owned(),
         on,
      }),
   )
   .ok()
   .map(ToggleNode::Switch)
}

fn update_toggle_node(toggle: &ToggleNode, label: &str, on: bool) {
   match toggle {
      ToggleNode::Checkbox(node) => {
         let _ = node.update_checkbox(&Checkbox {
            label:   label.to_owned(),
            checked: on,
         });
      },
      ToggleNode::Switch(node) => {
         let _ = node.update(&Component::Toggle(Toggle {
            label: label.to_owned(),
            on,
         }));
      },
   }
}

fn make_refresh_button_component(busy: bool) -> Component {
   Component::Button(Button {
      label:    if busy { "Обновляю…" } else { "Модели" }.to_owned(),
      icon:     Some(Icon::Mana("PuzzlePieceRetry".to_owned())),
      style:    ButtonStyle::Primary,
      active:   false,
      disabled: busy,
   })
}

fn make_speed_button_component(busy: bool) -> Component {
   Component::Button(Button {
      label:    if busy { "Тестирую…" } else { "Тест скорости" }.to_owned(),
      icon:     Some(Icon::Mana("CheckmarkLarge".to_owned())),
      style:    ButtonStyle::Pill,
      active:   true,
      disabled: busy,
   })
}

fn make_update_button_component(busy: bool) -> Component {
   if busy {
      return Component::Button(Button {
         label:    "Проверяю обновления…".to_owned(),
         icon:     Some(Icon::Mana("PuzzlePieceRetry".to_owned())),
         style:    ButtonStyle::Secondary,
         active:   false,
         disabled: true,
      });
   }
   if let Some(upd) = STATE.with_borrow(|s| s.update_available.clone()) {
      Component::Button(Button {
         label:    format!("Скопировать ссылку на {} (From a URL)", upd.tag),
         icon:     Some(Icon::Mana("PuzzlePieceRetry".to_owned())),
         style:    ButtonStyle::Primary,
         active:   false,
         disabled: false,
      })
   } else {
      Component::Button(Button {
         label:    "Проверить обновления".to_owned(),
         icon:     Some(Icon::Mana("PuzzlePieceRetry".to_owned())),
         style:    ButtonStyle::Ghost,
         active:   false,
         disabled: false,
      })
   }
}

fn default_footer_caption() -> String {
   format!(
      "v{} · Rust WASM · Discord Phoenix",
      env!("CARGO_PKG_VERSION")
   )
}

pub fn open_dashboard_page(channel_override: Option<u64>) {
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
      toast("Не удалось открыть панель на этой сборке.");
      return;
   };

   // 1. Hero banner centered inside a wrapper so it fits every iPhone & Desktop width cleanly.
   if let Ok(hero_wrap) = Node::create(
      Hook::DashboardStatic.into(),
      &Component::Column(Stack {
         gap:   Space::None,
         align: Align::Center,
         wrap:  false,
      }),
   ) && let Ok(banner) = Node::create(
      Hook::DashboardStatic.into(),
      &Component::Image(Image {
         url:    BANNER_URL.to_owned(),
         width:  340,
         height: 191,
      }),
   ) {
      hero_wrap.insert(&banner, None);
      root.insert(&hero_wrap, None);
   }

   // 2. Color-coded live status badge.
   let (badge_text, badge_color) = build_status_badge(&options);
   let Ok(badge_node) = Node::create(
      Hook::DashboardStatic.into(),
      &Component::Text(Text {
         value: badge_text,
         style: TextStyle::Label,
         color: Some(badge_color),
      }),
   ) else {
      return;
   };
   root.insert(&badge_node, None);

   // 3. Dark rounded status card (`TextStyle::Code` with syntax highlight disabled).
   let summary = build_status_summary(&options, channel_id);
   let Ok(status_node) = Node::create(
      Hook::DashboardStatus.into(),
      &Component::Text(Text {
         value: summary.clone(),
         style: TextStyle::Code,
         color: None,
      }),
   ) else {
      return;
   };
   let _ = status_node.set_code_highlight(false);
   root.insert(&status_node, None);

   // 4. Current channel grouped checkboxes (native Discord settings card on iOS).
   let (mut auto_check, mut outgoing_check) = (None, None);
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
            value: "Текущий канал".to_owned(),
            style: TextStyle::Heading,
            color: None,
         }),
      ) {
         root.insert(&hdr, None);
      }

      if let Some(t) = create_toggle_node(Hook::ToggleAutoChannel, LABEL_AUTO_INCOMING, inc_on) {
         root.insert(t.node(), None);
         auto_check = Some(t);
      }
      if let Some(t) = create_toggle_node(Hook::ToggleOutgoingChannel, LABEL_AUTO_OUTGOING, out_on)
      {
         root.insert(t.node(), None);
         outgoing_check = Some(t);
      }
   }

   // 5. Gemini model picker (native grouped list on iOS, dropdown on Desktop).
   if let Ok(hdr) = Node::create(
      Hook::DashboardStatic.into(),
      &Component::Text(Text {
         value: "Модель Gemini".to_owned(),
         style: TextStyle::Heading,
         color: None,
      }),
   ) {
      root.insert(&hdr, None);
   }

   let model_select = Node::create_select(
      Hook::SelectModel.into(),
      &build_model_select_spec(&options),
   )
   .ok();
   if let Some(sel) = &model_select {
      root.insert(sel, None);
   }

   // 6. Symmetric 2×2 action button grid with verified native Discord Mana icons.
   if let Ok(hdr) = Node::create(
      Hook::DashboardStatic.into(),
      &Component::Text(Text {
         value: "Инструменты".to_owned(),
         style: TextStyle::Heading,
         color: None,
      }),
   ) {
      root.insert(&hdr, None);
   }

   let mut refresh_btn = None;
   let mut speed_btn = None;
   if let Ok(grid) = Node::create(
      Hook::DashboardStatic.into(),
      &Component::Scroll(Scroll {
         max_height: None,
         columns:    2,
      }),
   ) {
      if let Ok(btn) = Node::create(
         Hook::BtnRefreshModels.into(),
         &make_refresh_button_component(false),
      ) {
         grid.insert(&btn, None);
         refresh_btn = Some(btn);
      }
      if let Ok(btn) = Node::create(
         Hook::BtnSpeedTest.into(),
         &make_speed_button_component(false),
      ) {
         grid.insert(&btn, None);
         speed_btn = Some(btn);
      }
      if let Ok(btn) = Node::create(
         Hook::BtnResetCooldowns.into(),
         &Component::Button(Button {
            label:    "Сброс лимита".to_owned(),
            icon:     Some(Icon::Mana("PuzzlePiecePlus".to_owned())),
            style:    ButtonStyle::Secondary,
            active:   false,
            disabled: false,
         }),
      ) {
         grid.insert(&btn, None);
      }
      if let Ok(btn) = Node::create(
         Hook::BtnClearCache.into(),
         &Component::Button(Button {
            label:    "Очистить кэш".to_owned(),
            icon:     Some(Icon::Mana("Trash".to_owned())),
            style:    ButtonStyle::Danger,
            active:   false,
            disabled: false,
         }),
      ) {
         grid.insert(&btn, None);
      }
      root.insert(&grid, None);
   }

   // 7. Adaptive update / one-tap copy update URL button.
   let update_btn = Node::create(
      Hook::BtnUpdatePlugin.into(),
      &make_update_button_component(false),
   )
   .ok();
   if let Some(btn) = &update_btn {
      root.insert(btn, None);
   }

   // 8. Live inline feedback strip (shows colored results for Refresh / Speed Test / Reset / Clear / Updates).
   let Ok(feedback_node) = Node::create(
      Hook::DashboardFeedback.into(),
      &Component::Text(Text {
         value: default_footer_caption(),
         style: TextStyle::Muted,
         color: None,
      }),
   ) else {
      return;
   };
   root.insert(&feedback_node, None);

   match open_page("Gemini Translate", &root) {
      Ok(page) => {
         STATE.with_borrow_mut(|state| {
            state.dashboard = Some(DashboardNodes {
               _page: page,
               channel_id,
               badge_node,
               status_node,
               feedback_node,
               auto_check,
               outgoing_check,
               model_select,
               refresh_btn,
               speed_btn,
               update_btn,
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
   let (badge_text, badge_color) = build_status_badge(&options);
   let summary = build_status_summary(&options, channel_id);
   let select_spec = build_model_select_spec(&options);
   let update_comp = make_update_button_component(false);

   STATE.with_borrow(|state| {
      if let Some(dash) = &state.dashboard {
         let _ = dash.badge_node.update(&Component::Text(Text {
            value: badge_text,
            style: TextStyle::Label,
            color: Some(badge_color),
         }));
         let _ = dash.status_node.update(&Component::Text(Text {
            value: summary,
            style: TextStyle::Code,
            color: None,
         }));
         let _ = dash.status_node.set_code_highlight(false);
         if let (Some(cid), Some(toggle)) = (dash.channel_id, &dash.auto_check) {
            update_toggle_node(toggle, LABEL_AUTO_INCOMING, state.auto_channels.contains(&cid));
         }
         if let (Some(cid), Some(toggle)) = (dash.channel_id, &dash.outgoing_check) {
            update_toggle_node(
               toggle,
               LABEL_AUTO_OUTGOING,
               state.outgoing_channels.contains(&cid),
            );
         }
         if let Some(sel) = &dash.model_select {
            let _ = sel.update_select(&select_spec);
         }
         if let Some(btn) = &dash.update_btn {
            let _ = btn.update(&update_comp);
         }
      }
   });
}

pub fn set_dashboard_feedback(message: &str, color: Option<u32>) {
   STATE.with_borrow(|state| {
      if let Some(dash) = &state.dashboard {
         let _ = dash.feedback_node.update(&Component::Text(Text {
            value: message.to_owned(),
            style: if color.is_some() {
               TextStyle::Label
            } else {
               TextStyle::Muted
            },
            color,
         }));
      }
   });
}

pub fn set_refresh_busy(busy: bool) {
   STATE.with_borrow(|state| {
      if let Some(btn) = state.dashboard.as_ref().and_then(|d| d.refresh_btn.as_ref()) {
         let _ = btn.update(&make_refresh_button_component(busy));
      }
   });
}

pub fn set_speed_busy(busy: bool) {
   STATE.with_borrow(|state| {
      if let Some(btn) = state.dashboard.as_ref().and_then(|d| d.speed_btn.as_ref()) {
         let _ = btn.update(&make_speed_button_component(busy));
      }
   });
}

pub fn set_update_busy(busy: bool) {
   let comp = make_update_button_component(busy);
   STATE.with_borrow(|state| {
      if let Some(btn) = state.dashboard.as_ref().and_then(|d| d.update_btn.as_ref()) {
         let _ = btn.update(&comp);
      }
   });
}
