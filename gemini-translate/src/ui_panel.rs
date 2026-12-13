//! Native action-first Sunbird UI (`ui::open_page`), Retina chat header button,
//! and Desktop live activity panel — crafted per `DESIGN.md` (Deft UI rules).

use gemini_translate_core::models::parse_api_keys;
use sunbird_sdk::Slot;

use crate::{
   Hook,
   api::active_top_model_label,
   settings::{AUTO_MODEL_VALUE, PluginOptions},
   state::{DashboardNodes, STATE, ToggleNode},
   sunbird::plugin::{
      host::now,
      log::{Level, write as log_write},
      types::Icon,
      ui::{
         Align, Button, ButtonStyle, Checkbox, Component, Dialog, DialogSize, Mounted, Node, Panel,
         PanelButton, PanelProgress, Scroll, Select, SelectEntry, Space, Stack, Text, TextStyle,
         Toggle, current_place, mount, open_dialog, open_page, toast,
      },
   },
};

const HEADER_ICON_URL: &str = "https://raw.githubusercontent.com/ayanamisuicide/23/dev/assets/icon-header.png";

const LABEL_AUTO_INCOMING: &str = "Входящие → Русский";
const LABEL_AUTO_OUTGOING: &str = "Исходящие → English";

pub const COLOR_OK: u32 = 0x23_A5_5A;
pub const COLOR_WARN: u32 = 0xF0_B2_32;
pub const COLOR_ERR: u32 = 0xF2_3F_43;
pub const COLOR_LOADING: u32 = 0x8B_9B_FF;

fn make_header_button_component(active: bool) -> Component {
   Component::Button(Button {
      label:    "Gemini Translate".to_owned(),
      icon:     Some(Icon::Url(HEADER_ICON_URL.to_owned())),
      style:    ButtonStyle::Icon,
      active,
      disabled: false,
   })
}

pub fn mount_header_button() -> Option<(Mounted, Node)> {
   let btn = Node::create(
      Hook::HeaderButton.into(),
      &make_header_button_component(false),
   )
   .ok()?;

   let mounted = mount(Slot::HeaderActions.name(), &btn).ok()?;
   Some((mounted, btn))
}

fn short_model_name(model: &str) -> &str {
   model.strip_prefix("gemini-").unwrap_or(model)
}

fn build_model_select_spec(options: &PluginOptions) -> Select {
   let mut entries = vec![SelectEntry {
      value: AUTO_MODEL_VALUE.to_owned(),
      label: "Авто (быстрая)".to_owned(),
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
         "Нужен Gemini API Key в настройках плагина".to_owned(),
         COLOR_WARN,
      );
   }
   let active_badge = STATE.with_borrow(|s| {
      if let Some(job) = &s.history_job {
         if job.total > 0 {
            return Some(format!("Перевод чата: {} / {}", job.done, job.total));
         }
         return Some("Загрузка истории чата…".to_owned());
      }
      if s.active_process_count() > 0 {
         return Some(format!(
            "Перевожу… (вх: {} · исх: {})",
            s.in_flight_messages.len(),
            s.active_outgoing
         ));
      }
      None
   });
   if let Some(text) = active_badge {
      return (text, COLOR_LOADING);
   }
   if let Some(upd) = STATE.with_borrow(|s| s.update_available.clone()) {
      return (format!("Доступно обновление {}", upd.tag), COLOR_LOADING);
   }
   let top = active_top_model_label(options);
   let model_label = if top.starts_with("auto") {
      "авто"
   } else {
      short_model_name(&top)
   };
   (
      format!("Готов · {model_label} · RU ↔ EN"),
      COLOR_OK,
   )
}

#[must_use]
pub fn build_status_summary(options: &PluginOptions, channel_id: Option<u64>) -> String {
   let keys = parse_api_keys(&options.api_key, &options.extra_api_keys);
   let now_ms = now();

   STATE.with_borrow(|state| {
      let cd_count = state.cooldowns.active_cooldown_count(now_ms);
      let key_status = if keys.is_empty() {
         "ключ не задан".to_owned()
      } else {
         format!("ключей: {}", keys.len())
      };
      let proc_status = if let Some(job) = &state.history_job {
         if job.total > 0 {
            format!("чат {}/{}", job.done, job.total)
         } else {
            "загрузка чата".to_owned()
         }
      } else if state.active_process_count() > 0 {
         format!("в работе: {}", state.active_process_count())
      } else {
         "ожидание".to_owned()
      };
      let scope_status = match channel_id {
         Some(cid) => {
            let inc = if state.auto_channels.contains(&cid) { "вкл" } else { "выкл" };
            let out = if state.outgoing_channels.contains(&cid) { "вкл" } else { "выкл" };
            format!("канал: вх {inc}, исх {out}")
         },
         None => format!(
            "каналов: {} вх, {} исх",
            state.auto_channels.len(),
            state.outgoing_channels.len()
         ),
      };
      format!(
         "{key_status} · {scope_status}\n{proc_status} · кэш {} · на экране {} · лимиты {cd_count}",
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

fn make_history_button_component() -> Component {
   let running = STATE.with_borrow(|s| s.history_job.clone());
   if let Some(job) = running {
      let label = if job.total > 0 {
         format!("Остановить ({}/{})", job.done, job.total)
      } else {
         "Остановить загрузку".to_owned()
      };
      Component::Button(Button {
         label,
         icon: Some(Icon::Mana("Trash".to_owned())),
         style: ButtonStyle::Danger,
         active: false,
         disabled: job.cancel_requested,
      })
   } else {
      Component::Button(Button {
         label:    "Перевести последние 30".to_owned(),
         icon:     Some(Icon::Mana("MagnifyingGlass".to_owned())),
         style:    ButtonStyle::Primary,
         active:   false,
         disabled: false,
      })
   }
}

fn make_refresh_button_component(busy: bool) -> Component {
   Component::Button(Button {
      label:    if busy { "Обновляю…" } else { "Модели" }.to_owned(),
      icon:     Some(Icon::Mana("PuzzlePieceRetry".to_owned())),
      style:    ButtonStyle::Secondary,
      active:   false,
      disabled: busy,
   })
}

fn make_speed_button_component(busy: bool) -> Component {
   Component::Button(Button {
      label:    if busy { "Тест…" } else { "Тест" }.to_owned(),
      icon:     Some(Icon::Mana("CheckmarkLarge".to_owned())),
      style:    ButtonStyle::Secondary,
      active:   false,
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
         label:    format!("Скопировать ссылку на {}", upd.tag),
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
   format!("v{} · Discord Phoenix", env!("CARGO_PKG_VERSION"))
}

pub fn open_dashboard_page(channel_override: Option<u64>) {
   // Close any stale page handle outside RefCell borrow before opening a fresh page.
   let prev = STATE.with_borrow_mut(|s| s.dashboard.take());
   drop(prev);

   let options = load_current_options();
   let channel_id = channel_override.or_else(|| current_place().channel);

   let root = match Node::create(
      Hook::DashboardRoot.into(),
      &Component::Column(Stack {
         gap:   Space::Md,
         align: Align::Stretch,
         wrap:  false,
      }),
   ) {
      Ok(n) => n,
      Err(err) => {
         let msg = format!("Не удалось создать панель: {err:?}");
         log_write(Level::Error, &msg);
         toast(&msg);
         return;
      },
   };

   // 1. Compact live status line at the top (zero layout shift, immediate state visibility).
   let (badge_text, badge_color) = build_status_badge(&options);
   let badge_node = match Node::create(
      Hook::DashboardStatic.into(),
      &Component::Text(Text {
         value: badge_text,
         style: TextStyle::Label,
         color: Some(badge_color),
      }),
   ) {
      Ok(n) => n,
      Err(err) => {
         let msg = format!("Ошибка создания статуса панели: {err:?}");
         log_write(Level::Error, &msg);
         toast(&msg);
         return;
      },
   };
   root.insert(&badge_node, None);

   // 2. Action-first: Current Channel controls immediately reachable on the first screen.
   let (mut auto_check, mut outgoing_check, mut history_btn) = (None, None, None);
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
      if let Ok(btn) = Node::create(
         Hook::BtnTranslateChat.into(),
         &make_history_button_component(),
      ) {
         root.insert(&btn, None);
         history_btn = Some(btn);
      }
   }

   // 3. Model selector.
   if let Ok(hdr) = Node::create(
      Hook::DashboardStatic.into(),
      &Component::Text(Text {
         value: "Модель".to_owned(),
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

   // 4. Diagnostics: compact 2-line summary + clean 2×2 action grid.
   if let Ok(hdr) = Node::create(
      Hook::DashboardStatic.into(),
      &Component::Text(Text {
         value: "Диагностика".to_owned(),
         style: TextStyle::Heading,
         color: None,
      }),
   ) {
      root.insert(&hdr, None);
   }

   let summary = build_status_summary(&options, channel_id);
   let status_node = match Node::create(
      Hook::DashboardStatus.into(),
      &Component::Text(Text {
         value: summary.clone(),
         style: TextStyle::Code,
         color: None,
      }),
   ) {
      Ok(n) => n,
      Err(err) => {
         let msg = format!("Ошибка создания сводки панели: {err:?}");
         log_write(Level::Error, &msg);
         toast(&msg);
         return;
      },
   };
   let _ = status_node.set_code_highlight(false);
   root.insert(&status_node, None);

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
            label:    "Сброс".to_owned(),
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
            label:    "Очистить".to_owned(),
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

   // 5. Update button & quiet footer feedback line.
   let update_btn = Node::create(
      Hook::BtnUpdatePlugin.into(),
      &make_update_button_component(false),
   )
   .ok();
   if let Some(btn) = &update_btn {
      root.insert(btn, None);
   }

   let feedback_node = match Node::create(
      Hook::DashboardFeedback.into(),
      &Component::Text(Text {
         value: default_footer_caption(),
         style: TextStyle::Muted,
         color: None,
      }),
   ) {
      Ok(n) => n,
      Err(err) => {
         let msg = format!("Ошибка создания футера панели: {err:?}");
         log_write(Level::Error, &msg);
         toast(&msg);
         return;
      },
   };
   root.insert(&feedback_node, None);

   let opened = open_page("Gemini Translate", &root).or_else(|page_err| {
      log_write(
         Level::Warn,
         &format!("gemini-translate: open_page failed ({page_err:?}), falling back to open_dialog"),
      );
      open_dialog(
         &Dialog {
            title:    "Gemini Translate".to_owned(),
            subtitle: None,
            size:     DialogSize::Medium,
         },
         &root,
         None,
      )
   });

   match opened {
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
               history_btn,
               model_select,
               refresh_btn,
               speed_btn,
               update_btn,
            });
         });
      },
      Err(err) => {
         let msg = format!("Не удалось открыть панель ({err:?})");
         log_write(Level::Error, &msg);
         toast(&msg);
      },
   }
}

pub fn refresh_dashboard_status() {
   let options = load_current_options();
   let channel_id = STATE.with_borrow(|s| s.dashboard.as_ref().and_then(|d| d.channel_id));
   let (badge_text, badge_color) = build_status_badge(&options);
   let summary = build_status_summary(&options, channel_id);
   let select_spec = build_model_select_spec(&options);
   let history_comp = make_history_button_component();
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
         if let Some(btn) = &dash.history_btn {
            let _ = btn.update(&history_comp);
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

/// Syncs all live activity indicators: header button highlight, Desktop `UserPanel` progress bar,
/// and open dashboard status card.
pub fn sync_activity_indicators() {
   STATE.with_borrow(|state| {
      let busy = state.active_process_count() > 0;
      if let Some(btn) = &state.header_btn {
         let _ = btn.update(&make_header_button_component(busy));
      }

      if let Some(panel) = &state.user_panel {
         if let Some(job) = &state.history_job {
            let (subtitle, progress) = if job.total > 0 {
               let frac = (job.done as f32 / job.total as f32).clamp(0.0, 1.0);
               (
                  format!("Перевод чата: {} / {}", job.done, job.total),
                  Some(PanelProgress {
                     value: frac,
                     start: job.done.to_string(),
                     end:   job.total.to_string(),
                  }),
               )
            } else {
               ("Загрузка истории чата…".to_owned(), None)
            };
            panel.update(Some(&Panel {
               image:    Some(HEADER_ICON_URL.to_owned()),
               title:    "Gemini Translate".to_owned(),
               subtitle,
               progress,
               buttons:  vec![PanelButton {
                  tag:    Hook::BtnTranslateChat.into(),
                  label:  "Стоп".to_owned(),
                  icon:   Some(Icon::Mana("Trash".to_owned())),
                  active: false,
               }],
            }));
         } else if busy {
            let mut parts = Vec::new();
            if !state.in_flight_messages.is_empty() {
               parts.push(format!("вх: {}", state.in_flight_messages.len()));
            }
            if state.active_outgoing > 0 {
               parts.push(format!("исх: {}", state.active_outgoing));
            }
            panel.update(Some(&Panel {
               image:    Some(HEADER_ICON_URL.to_owned()),
               title:    "Gemini Translate".to_owned(),
               subtitle: format!("Перевожу ({})", parts.join(" · ")),
               progress: None,
               buttons:  vec![],
            }));
         } else {
            panel.update(None);
         }
      }
   });

   if STATE.with_borrow(|s| s.dashboard.is_some()) {
      refresh_dashboard_status();
   }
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
