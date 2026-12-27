//! Interactive Sunbird v0.8.5+ UI:
//! - Desktop: draggable, minimizable floating panel (`ui::open_floating_panel`) with a live
//!   header status badge, native `SegmentedControl` tabs, `Slider`, `Progress`, `Badge`,
//!   native Mana `Toggle` switches, live RU <-> EN translator with `insert_composer`, and
//!   per-model pin/ping rows.
//! - Mobile (iOS / Android): graceful native `ui::open_page` fallback using touch-friendly
//!   `Pill` tabs and presets with zero `Icon::Svg` usage and zero layout shift.

use gemini_translate_core::{
   HISTORY_LIMIT_STEP, MAX_HISTORY_LIMIT, MIN_HISTORY_LIMIT,
   models::{ModelTier, apply_preferred_model, parse_api_keys},
   truncate_preview,
};
use sunbird_sdk::Slot;

use crate::{
   Hook,
   api::{ModelStatus, active_top_model_label, model_status_for},
   is_desktop,
   settings::{AUTO_MODEL_VALUE, PluginOptions},
   state::{
      ActiveTab, DashboardNodes, HistoryJob, ProgressNode, RecentEntry, STATE, SandboxDirection,
      SandboxState, StatusBadgeNode,
   },
   sunbird::plugin::{
      host::now,
      log::{Level, write as log_write},
      types::Icon,
      ui::{
         Align, Badge, Button, ButtonStyle, Component, Dialog, DialogSize, FloatingPanel, Input,
         InputStyle, Mounted, Node, Panel, PanelButton, PanelHeight, PanelProgress, PanelWidth,
         Progress, Scroll, Select, SelectEntry, Slider, SliderMark, Space, Stack, Text, TextStyle,
         Toggle, current_place, mount, open_dialog, open_floating_panel, open_page, toast,
      },
   },
};

const HEADER_ICON_URL: &str =
   "https://raw.githubusercontent.com/ayanamisuicide/23/dev/assets/icon-header.png";

const LABEL_AUTO_INCOMING: &str = "Входящие на русском";
const LABEL_AUTO_OUTGOING: &str = "Исходящие на английском";
const MAX_MODEL_ROWS: usize = 8;

pub const COLOR_OK: u32 = 0x22_A0_81;
pub const COLOR_ACCENT: u32 = 0x37_89_FC;
pub const COLOR_LOADING: u32 = 0x76_AA_FF;
pub const COLOR_WARN: u32 = 0xF0_B2_32;
pub const COLOR_ERR: u32 = 0xF2_3F_43;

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

pub fn load_current_options() -> PluginOptions {
   let (pinned, limit) =
      STATE.with_borrow(|s| (s.pinned_override.clone(), s.history_limit_override));
   PluginOptions::load(pinned.as_deref(), limit)
}

fn short_model_name(model: &str) -> &str {
   model.strip_prefix("gemini-").unwrap_or(model)
}

const fn tier_label(tier: ModelTier) -> &'static str {
   match tier {
      ModelTier::Ultra => "Ultra",
      ModelTier::Pro => "Pro",
      ModelTier::Thinking => "Think",
      ModelTier::Flash => "Flash",
      ModelTier::Lite => "Lite",
      ModelTier::Gemma => "Gemma",
      ModelTier::Nano => "Nano",
      ModelTier::Other => "Text",
   }
}

fn lang_short(target_lang: &str) -> &'static str {
   if target_lang.eq_ignore_ascii_case("English") {
      "EN"
   } else {
      "RU"
   }
}

fn create_status_badge(tag: Hook, text: &str, color: Option<u32>) -> Option<StatusBadgeNode> {
   if let Ok(badge) = Node::create_badge(
      tag.into(),
      &Badge {
         text: text.to_owned(),
         color,
      },
   ) {
      return Some(StatusBadgeNode::Badge(badge));
   }
   Node::create(
      tag.into(),
      &Component::Text(Text {
         value: text.to_owned(),
         style: TextStyle::Label,
         color,
      }),
   )
   .ok()
   .map(StatusBadgeNode::Text)
}

fn update_status_badge(target: &StatusBadgeNode, text: &str, color: Option<u32>) {
   match target {
      StatusBadgeNode::Badge(node) => {
         let _ = node.update_badge(&Badge {
            text: text.to_owned(),
            color,
         });
      },
      StatusBadgeNode::Text(node) => {
         let _ = node.update(&Component::Text(Text {
            value: text.to_owned(),
            style: TextStyle::Label,
            color,
         }));
      },
   }
}

fn create_progress_node(value: f32, label: &str) -> Option<ProgressNode> {
   if let Ok(bar) = Node::create_progress(
      Hook::DashboardStatic.into(),
      &Progress {
         value: value.clamp(0.0, 1.0),
         label: label.to_owned(),
      },
   ) {
      return Some(ProgressNode::Bar(bar));
   }
   Node::create(
      Hook::DashboardStatic.into(),
      &Component::Text(Text {
         value: label.to_owned(),
         style: TextStyle::Label,
         color: Some(COLOR_LOADING),
      }),
   )
   .ok()
   .map(ProgressNode::Text)
}

fn update_progress_node(target: &ProgressNode, value: f32, label: &str) {
   match target {
      ProgressNode::Bar(node) => {
         let _ = node.update_progress(&Progress {
            value: value.clamp(0.0, 1.0),
            label: label.to_owned(),
         });
      },
      ProgressNode::Text(node) => {
         let _ = node.update(&Component::Text(Text {
            value: label.to_owned(),
            style: TextStyle::Label,
            color: Some(COLOR_LOADING),
         }));
      },
   }
}

fn build_tabs_select(active: ActiveTab) -> Select {
   Select {
      entries:  vec![
         SelectEntry {
            value: ActiveTab::Translator.value().to_owned(),
            label: "Перевод".to_owned(),
         },
         SelectEntry {
            value: ActiveTab::Channel.value().to_owned(),
            label: "Чат".to_owned(),
         },
         SelectEntry {
            value: ActiveTab::Models.value().to_owned(),
            label: "Сервис".to_owned(),
         },
      ],
      selected: Some(active.value().to_owned()),
   }
}

fn build_model_select_spec(options: &PluginOptions) -> Select {
   let mut entries = vec![SelectEntry {
      value: AUTO_MODEL_VALUE.to_owned(),
      label: "Автовыбор по скорости".to_owned(),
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

fn build_history_slider(limit: usize) -> Slider {
   Slider {
      min:   MIN_HISTORY_LIMIT as f32,
      max:   MAX_HISTORY_LIMIT as f32,
      step:  HISTORY_LIMIT_STEP as f32,
      value: limit as f32,
      marks: [10.0, 20.0, 30.0, 40.0, 50.0]
         .into_iter()
         .map(|v| SliderMark {
            value: v,
            label: Some(format!("{}", v as u32)),
         })
         .collect(),
   }
}

fn compute_header_badge(options: &PluginOptions, channel_id: Option<u64>) -> (String, u32) {
   let keys = parse_api_keys(&options.api_key, &options.extra_api_keys);
   if keys.is_empty() {
      return ("Нужен ключ".to_owned(), COLOR_WARN);
   }
   STATE.with_borrow(|s| {
      if let Some(job) = &s.history_job {
         if job.total > 0 {
            return (format!("{}/{}", job.done, job.total), COLOR_ACCENT);
         }
         return ("Загрузка".to_owned(), COLOR_ACCENT);
      }
      if s.active_process_count() > 0 {
         return ("Перевожу".to_owned(), COLOR_ACCENT);
      }
      if let Some(cid) = channel_id {
         let inc = s.auto_channels.contains(&cid);
         let out = s.outgoing_channels.contains(&cid);
         match (inc, out) {
            (true, true) => return ("RU ↔ EN".to_owned(), COLOR_OK),
            (true, false) => return ("Входящие · RU".to_owned(), COLOR_OK),
            (false, true) => return ("Исходящие · EN".to_owned(), COLOR_OK),
            (false, false) => {},
         }
      }
      if s.update_available.is_some() {
         return ("Новая версия".to_owned(), COLOR_ACCENT);
      }
      ("Готово".to_owned(), COLOR_OK)
   })
}

fn compute_channel_status(options: &PluginOptions) -> (String, u32, String) {
   let keys = parse_api_keys(&options.api_key, &options.extra_api_keys);
   if keys.is_empty() {
      return (
         "Нужен ключ".to_owned(),
         COLOR_WARN,
         "Укажи Gemini API Key в настройках плагина".to_owned(),
      );
   }
   let active = STATE.with_borrow(|s| {
      if let Some(job) = &s.history_job {
         if job.total > 0 {
            return Some((
               "История".to_owned(),
               COLOR_ACCENT,
               format!("Обработано {} из {}", job.done, job.total),
            ));
         }
         return Some((
            "Загрузка".to_owned(),
            COLOR_ACCENT,
            "Получаю сообщения канала…".to_owned(),
         ));
      }
      if s.active_process_count() > 0 {
         return Some((
            "Перевожу".to_owned(),
            COLOR_ACCENT,
            format!(
               "входящие: {} · исходящие: {}",
               s.in_flight_messages.len(),
               s.active_outgoing
            ),
         ));
      }
      if let Some(upd) = &s.update_available {
         return Some((
            "Новая версия".to_owned(),
            COLOR_ACCENT,
            format!("Доступна версия {}", upd.tag),
         ));
      }
      None
   });
   if let Some(tuple) = active {
      return tuple;
   }

   let top = active_top_model_label(options);
   let subtitle = if options.preferred_model.is_empty() {
      if top.starts_with("auto") {
         "Автовыбор модели · RU ↔ EN".to_owned()
      } else {
         format!("{} · авто · RU ↔ EN", short_model_name(&top))
      }
   } else {
      format!("{} · закреплена", short_model_name(&options.preferred_model))
   };
   ("Готово".to_owned(), COLOR_OK, subtitle)
}

fn make_history_button_component(limit: usize, job: Option<&HistoryJob>) -> Component {
   if let Some(job) = job {
      let label = if job.total > 0 {
         format!("Остановить ({}/{})", job.done, job.total)
      } else {
         "Остановить".to_owned()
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
         label:    format!("Перевести историю · {limit}"),
         icon:     Some(Icon::Mana("MagnifyingGlass".to_owned())),
         style:    ButtonStyle::Primary,
         active:   false,
         disabled: false,
      })
   }
}

fn make_sandbox_run_component(busy: bool) -> Component {
   Component::Button(Button {
      label:    if busy { "Перевожу…" } else { "Перевести" }.to_owned(),
      icon:     Some(Icon::Mana("MagnifyingGlass".to_owned())),
      style:    ButtonStyle::Primary,
      active:   false,
      disabled: busy,
   })
}

fn make_refresh_button_component(busy: bool) -> Component {
   Component::Button(Button {
      label:    if busy { "Загрузка…" } else { "Обновить" }.to_owned(),
      icon:     Some(Icon::Mana("PuzzlePieceRetry".to_owned())),
      style:    ButtonStyle::Secondary,
      active:   false,
      disabled: busy,
   })
}

fn make_speed_button_component(busy: bool) -> Component {
   Component::Button(Button {
      label:    if busy { "Тест…" } else { "Проверить скорость" }.to_owned(),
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
         icon:     Some(Icon::Mana("Copy".to_owned())),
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

fn default_footer_caption(is_floating: bool) -> String {
   if is_floating {
      format!("Gemini Translate  /  v{}", env!("CARGO_PKG_VERSION"))
   } else {
      format!("v{} · Gemini Translate", env!("CARGO_PKG_VERSION"))
   }
}

enum TabSnapshot {
   Channel {
      channel_id:       Option<u64>,
      is_floating:      bool,
      limit:            usize,
      status:           (String, u32, String),
      inc_on:           bool,
      out_on:           bool,
      inc_cnt:          usize,
      out_cnt:          usize,
      active_job:       Option<HistoryJob>,
      history_btn_comp: Component,
   },
   Translator {
      sandbox: SandboxState,
      recent:  Vec<RecentEntry>,
   },
   Models {
      expanded:          bool,
      keys_count:        usize,
      cache_len:         usize,
      notes_len:         usize,
      cd_count:          usize,
      model_select_spec: Select,
      models:            Vec<(String, ModelTier, bool, ModelStatus)>,
      update_btn_comp:   Component,
   },
}

fn capture_tab_snapshot(
   tab: ActiveTab,
   options: &PluginOptions,
   channel_id: Option<u64>,
   is_floating: bool,
) -> TabSnapshot {
   match tab {
      ActiveTab::Channel => {
         let (inc_on, out_on, inc_cnt, out_cnt, active_job) = STATE.with_borrow(|s| {
            (
               channel_id.is_some_and(|cid| s.auto_channels.contains(&cid)),
               channel_id.is_some_and(|cid| s.outgoing_channels.contains(&cid)),
               s.auto_channels.len(),
               s.outgoing_channels.len(),
               s.history_job.clone(),
            )
         });
         let history_btn_comp = make_history_button_component(options.history_limit, active_job.as_ref());
         let status = compute_channel_status(options);
         TabSnapshot::Channel {
            channel_id,
            is_floating,
            limit: options.history_limit,
            status,
            inc_on,
            out_on,
            inc_cnt,
            out_cnt,
            active_job,
            history_btn_comp,
         }
      },
      ActiveTab::Translator => {
         let (sandbox, recent) = STATE.with_borrow(|s| {
            (
               s.sandbox.clone(),
               s.recent_translations.iter().cloned().collect::<Vec<_>>(),
            )
         });
         TabSnapshot::Translator { sandbox, recent }
      },
      ActiveTab::Models => {
         let keys_count = parse_api_keys(&options.api_key, &options.extra_api_keys).len();
         let now_ms = now();
         let (cache_len, notes_len, cd_count, ordered) = STATE.with_borrow(|s| {
            (
               s.cache.len(),
               s.notes.len(),
               s.cooldowns.active_cooldown_count(now_ms),
               apply_preferred_model(&s.models, &options.preferred_model),
            )
         });
         let models = ordered
            .iter()
            .take(MAX_MODEL_ROWS)
            .enumerate()
            .map(|(idx, m)| {
               let is_pinned =
                  !options.preferred_model.is_empty() && options.preferred_model == m.short_id;
               let status = model_status_for(options, &m.short_id, idx == 0);
               (m.short_id.clone(), m.tier, is_pinned, status)
            })
            .collect();
         let model_select_spec = build_model_select_spec(options);
         let update_btn_comp = make_update_button_component(false);
         TabSnapshot::Models {
            expanded: STATE.with_borrow(|s| s.show_diagnostics),
            keys_count,
            cache_len,
            notes_len,
            cd_count,
            model_select_spec,
            models,
            update_btn_comp,
         }
      },
   }
}

#[derive(Default)]
struct BuiltTab {
   /// Direct children of `body_container` without a dedicated top-level handle field.
   body_children:    Vec<Node>,
   channel_badge:    Option<StatusBadgeNode>,
   channel_model:    Option<Node>,
   /// Direct child of `body_container`
   auto_toggle:      Option<Node>,
   /// Direct child of `body_container`
   outgoing_toggle:  Option<Node>,
   history_label:    Option<Node>,
   /// Direct child of `body_container`
   history_slider:   Option<Node>,
   history_pills:    Vec<(usize, Node)>,
   /// Direct child of `body_container`
   history_progress: Option<ProgressNode>,
   history_has_bar:  bool,
   history_btn:      Option<Node>,
   /// Direct child of `body_container`
   sandbox_input:    Option<Node>,
   sandbox_run_btn:  Option<Node>,
   /// Direct child of `body_container`
   model_select:     Option<Node>,
   refresh_btn:      Option<Node>,
   speed_btn:        Option<Node>,
   /// Direct child of `body_container`
   update_btn:       Option<Node>,
   shown_models:     Vec<String>,
}

fn section(body: &Node, out: &mut BuiltTab, title: &str, detail: &str) {
   if let Ok(group) = Node::create(
      Hook::DashboardStatic.into(),
      &Component::Column(Stack { gap: Space::Xs, align: Align::Start, wrap: false }),
   ) {
      for (value, style) in [(title, TextStyle::Heading), (detail, TextStyle::Muted)] {
         if let Ok(line) = Node::create(
            Hook::DashboardStatic.into(),
            &Component::Text(Text { value: value.to_owned(), style, color: None }),
         ) {
            group.insert(&line, None);
         }
      }
      body.insert(&group, None);
      out.body_children.push(group);
   }
}

fn populate_tab_from_snapshot(body: &Node, snapshot: TabSnapshot) -> BuiltTab {
   match snapshot {
      TabSnapshot::Channel {
         channel_id,
         is_floating,
         limit,
         status,
         inc_on,
         out_on,
         inc_cnt,
         out_cnt,
         active_job,
         history_btn_comp,
      } => {
         let mut out = BuiltTab::default();
         let (badge_text, badge_color, model_subtitle) = status;

         section(body, &mut out, "Автоперевод", "Действует только в выбранном чате.");

         if let Ok(status_row) = Node::create(
            Hook::DashboardStatic.into(),
            &Component::Row(Stack {
               gap:   Space::Sm,
               align: Align::Center,
               wrap:  true,
            }),
         ) {
            if let Some(badge) =
               create_status_badge(Hook::DashboardStatic, &badge_text, Some(badge_color))
            {
               status_row.insert(badge.node(), None);
               out.channel_badge = Some(badge);
            }
            if let Ok(sub) = Node::create(
               Hook::DashboardStatic.into(),
               &Component::Text(Text {
                  value: model_subtitle,
                  style: TextStyle::Muted,
                  color: None,
               }),
            ) {
               status_row.insert(&sub, None);
               out.channel_model = Some(sub);
            }
            body.insert(&status_row, None);
            out.body_children.push(status_row);
         }

         if channel_id.is_some() {
            if let Ok(t) = Node::create(
               Hook::ToggleAutoChannel.into(),
               &Component::Toggle(Toggle {
                  label: LABEL_AUTO_INCOMING.to_owned(),
                  on:    inc_on,
               }),
            ) {
               body.insert(&t, None);
               out.auto_toggle = Some(t);
            }
            if let Ok(t) = Node::create(
               Hook::ToggleOutgoingChannel.into(),
               &Component::Toggle(Toggle {
                  label: LABEL_AUTO_OUTGOING.to_owned(),
                  on:    out_on,
               }),
            ) {
               body.insert(&t, None);
               out.outgoing_toggle = Some(t);
            }
         } else {
            if let Ok(note) = Node::create(
               Hook::DashboardStatic.into(),
               &Component::Text(Text {
                  value: "Открой текстовый канал, чтобы включить автоперевод".to_owned(),
                  style: TextStyle::Muted,
                  color: None,
               }),
            ) {
               body.insert(&note, None);
               out.body_children.push(note);
            }
            if let Ok(row) = Node::create(
               Hook::DashboardStatic.into(),
               &Component::Row(Stack {
                  gap:   Space::Xs,
                  align: Align::Center,
                  wrap:  true,
               }),
            ) {
               if let Some(b) = create_status_badge(
                  Hook::DashboardStatic,
                  &format!("Входящих каналов: {inc_cnt}"),
                  if inc_cnt > 0 { Some(COLOR_OK) } else { None },
               ) {
                  row.insert(b.node(), None);
               }
               if let Some(b) = create_status_badge(
                  Hook::DashboardStatic,
                  &format!("Исходящих каналов: {out_cnt}"),
                  if out_cnt > 0 {
                     Some(COLOR_ACCENT)
                  } else {
                     None
                  },
               ) {
                  row.insert(b.node(), None);
               }
               body.insert(&row, None);
               out.body_children.push(row);
            }
         }

         if let Ok(div) = Node::create(Hook::DashboardStatic.into(), &Component::Divider) {
            body.insert(&div, None);
            out.body_children.push(div);
         }

         if let Ok(hdr_row) = Node::create(
            Hook::DashboardStatic.into(),
            &Component::Row(Stack {
               gap:   Space::Sm,
               align: Align::Center,
               wrap:  true,
            }),
         ) {
            if let Ok(hdr) = Node::create(
               Hook::DashboardStatic.into(),
               &Component::Text(Text {
                  value: "История чата".to_owned(),
                  style: TextStyle::Heading,
                  color: None,
               }),
            ) {
               hdr_row.insert(&hdr, None);
            }
            if let Ok(lbl) = Node::create(
               Hook::DashboardStatic.into(),
               &Component::Text(Text {
                  value: format!("{limit} сообщ."),
                  style: TextStyle::Muted,
                  color: None,
               }),
            ) {
               hdr_row.insert(&lbl, None);
               out.history_label = Some(lbl);
            }
            body.insert(&hdr_row, None);
            out.body_children.push(hdr_row);
         }

         if let Ok(slider) =
            Node::create_slider(Hook::HistorySlider.into(), &build_history_slider(limit))
         {
            body.insert(&slider, None);
            out.history_slider = Some(slider);
         } else if let Ok(presets) = Node::create(
            Hook::DashboardStatic.into(),
            &Component::Row(Stack {
               gap:   Space::Xs,
               align: Align::Center,
               wrap:  true,
            }),
         ) {
            for (preset, tag) in [
               (15usize, Hook::HistoryPreset15),
               (30usize, Hook::HistoryPreset30),
               (50usize, Hook::HistoryPreset50),
            ] {
               if let Ok(pill) = Node::create(
                  tag.into(),
                  &Component::Button(Button {
                     label:    format!("{preset} сообщ."),
                     icon:     None,
                     style:    ButtonStyle::Pill,
                     active:   limit == preset,
                     disabled: false,
                  }),
               ) {
                  presets.insert(&pill, None);
                  out.history_pills.push((preset, pill));
               }
            }
            body.insert(&presets, None);
            out.body_children.push(presets);
         }

         if let Some(job) = active_job {
            let (frac, label) = if job.total > 0 {
               (
                  job.done as f32 / job.total as f32,
                  format!("Переведено {} из {}", job.done, job.total),
               )
            } else {
               (0.08, "Загрузка сообщений…".to_owned())
            };
            if let Some(bar) = create_progress_node(frac, &label) {
               body.insert(bar.node(), None);
               out.history_progress = Some(bar);
               out.history_has_bar = true;
            }
         }

         if let Ok(actions_row) = Node::create(
            Hook::DashboardStatic.into(),
            &Component::Row(Stack {
               gap:   Space::Sm,
               align: Align::Center,
               wrap:  true,
            }),
         ) {
            if let Ok(btn) = Node::create(Hook::BtnTranslateChat.into(), &history_btn_comp) {
               actions_row.insert(&btn, None);
               out.history_btn = Some(btn);
            }
            if let Ok(clear_notes) = Node::create(
               Hook::BtnClearNotes.into(),
               &Component::Button(Button {
                  label:    "Скрыть переводы в чате".to_owned(),
                  icon:     Some(Icon::Mana("Trash".to_owned())),
                  style:    ButtonStyle::Icon,
                  active:   false,
                  disabled: false,
               }),
            ) {
               actions_row.insert(&clear_notes, None);
            }
            body.insert(&actions_row, None);
            out.body_children.push(actions_row);
         }

         if is_floating
            && let Ok(hint) = Node::create(
               Hook::DashboardStatic.into(),
               &Component::Text(Text {
                  value: "Команды: /tr  ·  /ru  ·  /en отправляет перевод".to_owned(),
                  style: TextStyle::Muted,
                  color: None,
               }),
            )
         {
            body.insert(&hint, None);
            out.body_children.push(hint);
         }

         out
      },

      TabSnapshot::Translator { sandbox, recent } => {
         let mut out = BuiltTab::default();

         section(body, &mut out, "Перевод текста", "Выбери язык результата или оставь автовыбор.");

         if let Ok(dir_row) = Node::create(
            Hook::DashboardStatic.into(),
            &Component::Row(Stack {
               gap:   Space::Xs,
               align: Align::Center,
               wrap:  true,
            }),
         ) {
            for (dir, tag, label) in [
               (SandboxDirection::Auto, Hook::DirAuto, "Авто"),
               (SandboxDirection::ToRussian, Hook::DirRu, "Русский"),
               (SandboxDirection::ToEnglish, Hook::DirEn, "English"),
            ] {
               if let Ok(pill) = Node::create(
                  tag.into(),
                  &Component::Button(Button {
                     label:    label.to_owned(),
                     icon:     None,
                     style:    ButtonStyle::Pill,
                     active:   sandbox.direction == dir,
                     disabled: false,
                  }),
               ) {
                  dir_row.insert(&pill, None);
               }
            }
            body.insert(&dir_row, None);
            out.body_children.push(dir_row);
         }

         if let Ok(input) = Node::create(
            Hook::SandboxInput.into(),
            &Component::Input(Input {
               initial:     sandbox.draft.clone(),
               placeholder: "Напиши или вставь текст…".to_owned(),
               style:       InputStyle::Plain,
               multiline:   true,
            }),
         ) {
            body.insert(&input, None);
            out.sandbox_input = Some(input);
         }

         if let Ok(btn_row) = Node::create(
            Hook::DashboardStatic.into(),
            &Component::Row(Stack {
               gap:   Space::Sm,
               align: Align::Center,
               wrap:  true,
            }),
         ) {
            if let Ok(run_btn) = Node::create(
               Hook::BtnSandboxRun.into(),
               &make_sandbox_run_component(sandbox.busy),
            ) {
               btn_row.insert(&run_btn, None);
               out.sandbox_run_btn = Some(run_btn);
            }
            if let Ok(clear_btn) = Node::create(
               Hook::BtnSandboxClear.into(),
               &Component::Button(Button {
                  label:    "Очистить поле".to_owned(),
                  icon:     Some(Icon::Mana("Trash".to_owned())),
                  style:    ButtonStyle::Icon,
                  active:   false,
                  disabled: sandbox.busy,
               }),
            ) {
               btn_row.insert(&clear_btn, None);
            }
            body.insert(&btn_row, None);
            out.body_children.push(btn_row);
         }

         if let Some(err) = &sandbox.error
            && let Ok(err_node) = Node::create(
               Hook::DashboardStatic.into(),
               &Component::Text(Text {
                  value: err.clone(),
                  style: TextStyle::Label,
                  color: Some(COLOR_ERR),
               }),
            )
         {
            body.insert(&err_node, None);
            out.body_children.push(err_node);
         }

         if let Some(res) = &sandbox.result {
            if let Ok(res_body) = Node::create(
               Hook::DashboardStatic.into(),
               &Component::Text(Text {
                  value: res.translated.clone(),
                  style: TextStyle::Heading,
                  color: None,
               }),
            ) {
               body.insert(&res_body, None);
               out.body_children.push(res_body);
            }

            if let Ok(act_row) = Node::create(
               Hook::DashboardStatic.into(),
               &Component::Row(Stack {
                  gap:   Space::Xs,
                  align: Align::Center,
                  wrap:  true,
               }),
            ) {
               if let Ok(ins) = Node::create(
                  Hook::BtnSandboxInsert.into(),
                  &Component::Button(Button {
                     label:    "Вставить в чат".to_owned(),
                     icon:     Some(Icon::Mana("PanelOpen".to_owned())),
                     style:    ButtonStyle::Primary,
                     active:   false,
                     disabled: false,
                  }),
               ) {
                  act_row.insert(&ins, None);
               }
               if let Ok(cp) = Node::create(
                  Hook::BtnSandboxCopy.into(),
                  &Component::Button(Button {
                     label:    "Копировать".to_owned(),
                     icon:     Some(Icon::Mana("Copy".to_owned())),
                     style:    ButtonStyle::Secondary,
                     active:   false,
                     disabled: false,
                  }),
               ) {
                  act_row.insert(&cp, None);
               }
               if let Ok(retry) = Node::create(
                  Hook::BtnSandboxRetry.into(),
                  &Component::Button(Button {
                     label:    "Перевести заново без кэша".to_owned(),
                     icon:     Some(Icon::Mana("PuzzlePieceRetry".to_owned())),
                     style:    ButtonStyle::Icon,
                     active:   false,
                     disabled: sandbox.busy,
                  }),
               ) {
                  act_row.insert(&retry, None);
               }
               body.insert(&act_row, None);
               out.body_children.push(act_row);
            }

            if let Ok(meta_row) = Node::create(
               Hook::DashboardStatic.into(),
               &Component::Row(Stack {
                  gap:   Space::Xs,
                  align: Align::Center,
                  wrap:  true,
               }),
            ) {
               if let Some(lang_badge) = create_status_badge(
                  Hook::DashboardStatic,
                  &format!("→ {}", lang_short(&res.target_lang)),
                  Some(COLOR_ACCENT),
               ) {
                  meta_row.insert(lang_badge.node(), None);
               }
               let speed_text = if res.cached {
                  format!("{} · кэш", short_model_name(&res.used_model))
               } else {
                  format!("{} · {} мс", short_model_name(&res.used_model), res.latency_ms)
               };
               if let Some(model_badge) =
                  create_status_badge(Hook::DashboardStatic, &speed_text, None)
               {
                  meta_row.insert(model_badge.node(), None);
               }
               body.insert(&meta_row, None);
               out.body_children.push(meta_row);
            }

         }

         if let Ok(div) = Node::create(Hook::DashboardStatic.into(), &Component::Divider) {
            body.insert(&div, None);
            out.body_children.push(div);
         }

         if let Ok(hdr) = Node::create(
            Hook::DashboardStatic.into(),
            &Component::Text(Text {
               value: "Недавние".to_owned(),
               style: TextStyle::Heading,
               color: None,
            }),
         ) {
            body.insert(&hdr, None);
            out.body_children.push(hdr);
         }

         if recent.is_empty() {
            if let Ok(empty) = Node::create(
               Hook::DashboardStatic.into(),
               &Component::Text(Text {
                  value: "Здесь сохраняются пять последних переводов за сеанс.".to_owned(),
                  style: TextStyle::Muted,
                  color: None,
               }),
            ) {
               body.insert(&empty, None);
               out.body_children.push(empty);
            }
         } else if let Ok(scroll) = Node::create(
            Hook::DashboardStatic.into(),
            &Component::Scroll(Scroll {
               max_height: Some(180),
               columns:    1,
            }),
         ) {
            for (idx, entry) in recent.iter().take(Hook::RECENT_COPY.len()).enumerate() {
               let Ok(item) = Node::create(
                  Hook::DashboardStatic.into(),
                  &Component::Column(Stack {
                     gap:   Space::Xs,
                     align: Align::Stretch,
                     wrap:  false,
                  }),
               ) else {
                  continue;
               };

               if let Ok(top) = Node::create(
                  Hook::DashboardStatic.into(),
                  &Component::Row(Stack {
                     gap:   Space::Xs,
                     align: Align::Center,
                     wrap:  false,
                  }),
               ) {
                  if let Ok(tr) = Node::create(
                     Hook::DashboardStatic.into(),
                     &Component::Text(Text {
                        value: truncate_preview(&entry.translated, 92),
                        style: TextStyle::Body,
                        color: None,
                     }),
                  ) {
                     top.insert(&tr, None);
                  }
                  if let Ok(ins) = Node::create(
                     Hook::RECENT_INSERT[idx].into(),
                     &Component::Button(Button {
                        label:    "Вставить в чат".to_owned(),
                        icon:     Some(Icon::Mana("PanelOpen".to_owned())),
                        style:    ButtonStyle::Icon,
                        active:   false,
                        disabled: false,
                     }),
                  ) {
                     top.insert(&ins, None);
                  }
                  if let Ok(cp) = Node::create(
                     Hook::RECENT_COPY[idx].into(),
                     &Component::Button(Button {
                        label:    "Копировать".to_owned(),
                        icon:     Some(Icon::Mana("Copy".to_owned())),
                        style:    ButtonStyle::Icon,
                        active:   false,
                        disabled: false,
                     }),
                  ) {
                     top.insert(&cp, None);
                  }
                  item.insert(&top, None);
               }

               let meta = format!(
                  "→ {} · {} · «{}»",
                  lang_short(&entry.target_lang),
                  short_model_name(&entry.used_model),
                  truncate_preview(&entry.original, 64)
               );
               if let Ok(sub) = Node::create(
                  Hook::DashboardStatic.into(),
                  &Component::Text(Text {
                     value: meta,
                     style: TextStyle::Muted,
                     color: None,
                  }),
               ) {
                  item.insert(&sub, None);
               }

               scroll.insert(&item, None);
            }
            body.insert(&scroll, None);
            out.body_children.push(scroll);
         }

         out
      },

      TabSnapshot::Models {
         expanded,
         keys_count,
         cache_len,
         notes_len,
         cd_count,
         model_select_spec,
         models,
         update_btn_comp,
      } => {
         let mut out = BuiltTab::default();

         section(body, &mut out, "Модель Gemini", "Выбери модель в списке или закрепи её нажатием.");

         if let Ok(sel) = Node::create_select(Hook::SelectModel.into(), &model_select_spec) {
            body.insert(&sel, None);
            out.model_select = Some(sel);
         }

         if models.is_empty() {
            if let Ok(empty) = Node::create(
               Hook::DashboardStatic.into(),
               &Component::Text(Text {
                  value: "Нажми «Обновить», чтобы загрузить доступные модели Gemini".to_owned(),
                  style: TextStyle::Muted,
                  color: None,
               }),
            ) {
               body.insert(&empty, None);
               out.body_children.push(empty);
            }
         } else if let Ok(scroll) = Node::create(
            Hook::DashboardStatic.into(),
            &Component::Scroll(Scroll {
               max_height: Some(200),
               columns:    1,
            }),
         ) {
            for (idx, (short_id, tier, is_pinned, status)) in models.iter().enumerate() {
               let (badge_label, badge_color) = match status {
                  ModelStatus::Pinned => ("Выбрана".to_owned(), Some(COLOR_ACCENT)),
                  ModelStatus::ActiveAuto => ("Авто".to_owned(), Some(COLOR_OK)),
                  ModelStatus::CooldownSecs(s) => (format!("Пауза · {s} с"), Some(COLOR_WARN)),
                  ModelStatus::Exhausted => ("Лимит".to_owned(), Some(COLOR_ERR)),
                  ModelStatus::Ready => (tier_label(*tier).to_owned(), None),
               };

               out.shown_models.push(short_id.clone());

               let Ok(row) = Node::create(
                  Hook::DashboardStatic.into(),
                  &Component::Row(Stack {
                     gap:   Space::Xs,
                     align: Align::Center,
                     wrap:  false,
                  }),
               ) else {
                  continue;
               };

               let row_label = if *is_pinned {
                  format!("{} · {}", short_model_name(short_id), tier_label(*tier))
               } else {
                  short_model_name(short_id).to_owned()
               };

               if let Ok(pin_btn) = Node::create(
                  Hook::MODEL_PIN[idx].into(),
                  &Component::Button(Button {
                     label:    row_label,
                     icon:     None,
                     style:    ButtonStyle::Ghost,
                     active:   *is_pinned,
                     disabled: false,
                  }),
               ) {
                  row.insert(&pin_btn, None);
               }

               if let Some(badge) =
                  create_status_badge(Hook::DashboardStatic, &badge_label, badge_color)
               {
                  row.insert(badge.node(), None);
               }

               if let Ok(test_btn) = Node::create(
                  Hook::MODEL_TEST[idx].into(),
                  &Component::Button(Button {
                     label:    format!("Проверить {}", short_model_name(short_id)),
                     icon:     Some(Icon::Mana("CheckmarkLarge".to_owned())),
                     style:    ButtonStyle::Icon,
                     active:   false,
                     disabled: false,
                  }),
               ) {
                  row.insert(&test_btn, None);
               }

               scroll.insert(&row, None);
            }
            body.insert(&scroll, None);
            out.body_children.push(scroll);
         }

         if let Ok(div) = Node::create(Hook::DashboardStatic.into(), &Component::Divider) {
            body.insert(&div, None);
            out.body_children.push(div);
         }

         if let Ok(tools) = Node::create(
            Hook::DashboardStatic.into(),
            &Component::Row(Stack {
               gap:   Space::Xs,
               align: Align::Center,
               wrap:  true,
            }),
         ) {
            if let Ok(btn) = Node::create(
               Hook::BtnRefreshModels.into(),
               &make_refresh_button_component(false),
            ) {
               tools.insert(&btn, None);
               out.refresh_btn = Some(btn);
            }
            if let Ok(btn) =
               Node::create(Hook::BtnSpeedTest.into(), &make_speed_button_component(false))
            {
               tools.insert(&btn, None);
               out.speed_btn = Some(btn);
            }
            body.insert(&tools, None);
            out.body_children.push(tools);
         }
         if let Ok(btn) = Node::create(Hook::BtnUpdatePlugin.into(), &update_btn_comp) {
            body.insert(&btn, None);
            out.update_btn = Some(btn);
         }

         if let Ok(btn) = Node::create(
            Hook::ToggleDiagnostics.into(),
            &Component::Button(Button {
               label: if expanded {
                  "Скрыть диагностику".to_owned()
               } else if keys_count == 0 {
                  "Диагностика · нужен ключ".to_owned()
               } else if cd_count > 0 {
                  format!("Диагностика · ограничений: {cd_count}")
               } else {
                  "Диагностика и кэш".to_owned()
               },
               icon: None,
               style: ButtonStyle::Ghost,
               active: expanded,
               disabled: false,
            }),
         ) {
            body.insert(&btn, None);
            out.body_children.push(btn);
            if !expanded {
               return out;
            }
         }

         if let Ok(metrics) = Node::create(
            Hook::DashboardStatic.into(),
            &Component::Row(Stack {
               gap:   Space::Xs,
               align: Align::Center,
               wrap:  true,
            }),
         ) {
            if let Some(b) = create_status_badge(
               Hook::DashboardStatic,
               &format!("Ключей: {keys_count}"),
               Some(if keys_count > 0 { COLOR_OK } else { COLOR_ERR }),
            ) {
               metrics.insert(b.node(), None);
            }
            if let Some(b) = create_status_badge(
               Hook::DashboardStatic,
               &format!("Кэш: {cache_len}"),
               Some(COLOR_ACCENT),
            ) {
               metrics.insert(b.node(), None);
            }
            if let Some(b) =
               create_status_badge(Hook::DashboardStatic, &format!("В чате: {notes_len}"), None)
            {
               metrics.insert(b.node(), None);
            }
            if let Some(b) = create_status_badge(
               Hook::DashboardStatic,
               &format!("Лимиты: {cd_count}"),
               Some(if cd_count > 0 { COLOR_WARN } else { COLOR_OK }),
            ) {
               metrics.insert(b.node(), None);
            }
            body.insert(&metrics, None);
            out.body_children.push(metrics);
         }

         if let Ok(tools) = Node::create(
            Hook::DashboardStatic.into(),
            &Component::Row(Stack { gap: Space::Sm, align: Align::Center, wrap: true }),
         ) {
            if let Ok(btn) = Node::create(
               Hook::BtnResetCooldowns.into(),
               &Component::Button(Button {
                  label:    "Снять паузы".to_owned(),
                  icon:     Some(Icon::Mana("PuzzlePiecePlus".to_owned())),
                  style:    ButtonStyle::Secondary,
                  active:   false,
                  disabled: false,
               }),
            ) {
               tools.insert(&btn, None);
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
               tools.insert(&btn, None);
            }
            body.insert(&tools, None);
            out.body_children.push(tools);
         }

         out
      },
   }
}

fn clear_dashboard_body(dash: &mut DashboardNodes) {
   for node in std::mem::take(&mut dash.body_children) {
      dash.body_container.remove(&node);
   }
   if let Some(node) = dash.auto_toggle.take() {
      dash.body_container.remove(&node);
   }
   if let Some(node) = dash.outgoing_toggle.take() {
      dash.body_container.remove(&node);
   }
   if let Some(node) = dash.history_slider.take() {
      dash.body_container.remove(&node);
   }
   if let Some(bar) = dash.history_progress.take() {
      dash.body_container.remove(bar.node());
   }
   if let Some(node) = dash.sandbox_input.take() {
      dash.body_container.remove(&node);
   }
   if let Some(node) = dash.model_select.take() {
      dash.body_container.remove(&node);
   }
   if let Some(node) = dash.update_btn.take() {
      dash.body_container.remove(&node);
   }
   dash.channel_badge = None;
   dash.channel_model = None;
   dash.history_label = None;
   dash.history_pills.clear();
   dash.history_has_bar = false;
   dash.history_btn = None;
   dash.sandbox_run_btn = None;
   dash.refresh_btn = None;
   dash.speed_btn = None;
   dash.shown_models.clear();
}

/// Opens the interactive floating panel on Desktop (falling back to `open_page` / `open_dialog`
/// on phones). When `allow_toggle_close` is true and the panel is already open for the same
/// channel, toggles it closed cleanly.
pub fn open_dashboard_page(channel_override: Option<u64>, allow_toggle_close: bool) {
   let resolved_channel = channel_override.or_else(|| current_place().channel);

   if allow_toggle_close {
      let existing = STATE.with_borrow(|s| s.dashboard.as_ref().map(|d| d.channel_id));
      if let Some(open_channel) = existing {
         if open_channel == resolved_channel || resolved_channel.is_none() {
            let prev = STATE.with_borrow_mut(|s| s.dashboard.take());
            drop(prev);
            sync_activity_indicators();
            return;
         }
         STATE.with_borrow_mut(|s| {
            if let Some(d) = &mut s.dashboard {
               d.channel_id = resolved_channel;
            }
         });
         rebuild_active_tab();
         refresh_dashboard_status();
         return;
      }
   }

   // Close any stale panel handle outside RefCell borrow before opening a fresh one.
   let prev = STATE.with_borrow_mut(|s| s.dashboard.take());
   drop(prev);

   let options = load_current_options();
   let active_tab = if !allow_toggle_close && channel_override.is_some() {
      ActiveTab::Channel
   } else {
      STATE.with_borrow(|s| s.last_tab)
   };
   let desktop_hint = is_desktop();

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

   // 1. Segmented tabs on Desktop, Pill tabs on Mobile
   let mut tab_segmented = None;
   let mut tab_pills = Vec::new();
   if let Ok(seg) = Node::create_segmented(Hook::TabSegmented.into(), &build_tabs_select(active_tab))
   {
      root.insert(&seg, None);
      tab_segmented = Some(seg);
   } else if let Ok(row) = Node::create(
      Hook::DashboardStatic.into(),
      &Component::Row(Stack {
         gap:   Space::Xs,
         align: Align::Center,
         wrap:  true,
      }),
   ) {
      for (tab, tag, label) in [
         (ActiveTab::Translator, Hook::TabTranslator, "Перевод"),
         (ActiveTab::Channel, Hook::TabChannel, "Чат"),
         (ActiveTab::Models, Hook::TabModels, "Сервис"),
      ] {
         if let Ok(pill) = Node::create(
            tag.into(),
            &Component::Button(Button {
               label:    label.to_owned(),
               icon:     None,
               style:    ButtonStyle::Pill,
               active:   tab == active_tab,
               disabled: false,
            }),
         ) {
            row.insert(&pill, None);
            tab_pills.push((tab, pill));
         }
      }
      root.insert(&row, None);
   }

   // 2. Dynamic tab body container populated before mount so frame 1 is complete
   let body_container = match Node::create(
      Hook::DashboardStatic.into(),
      &Component::Column(Stack {
         gap:   Space::Md,
         align: Align::Stretch,
         wrap:  false,
      }),
   ) {
      Ok(n) => n,
      Err(err) => {
         let msg = format!("Ошибка контейнера панели: {err:?}");
         log_write(Level::Error, &msg);
         toast(&msg);
         return;
      },
   };
   let snapshot = capture_tab_snapshot(active_tab, &options, resolved_channel, desktop_hint);
   let built = populate_tab_from_snapshot(&body_container, snapshot);
   root.insert(&body_container, None);

   // 3. Quiet footer
   let feedback_node = match Node::create(
      Hook::DashboardFeedback.into(),
      &Component::Text(Text {
         value: default_footer_caption(desktop_hint),
         style: TextStyle::Muted,
         color: None,
      }),
   ) {
      Ok(n) => n,
      Err(err) => {
         let msg = format!("Ошибка создания футера: {err:?}");
         log_write(Level::Error, &msg);
         toast(&msg);
         return;
      },
   };
   root.insert(&feedback_node, None);

   // 4. Floating panel header with live status badge (Desktop only)
   let (header_tree, header_badge) = if desktop_hint {
      let (hdr_text, hdr_color) = compute_header_badge(&options, resolved_channel);
      match Node::create(
         Hook::DashboardHeader.into(),
         &Component::Row(Stack {
            gap:   Space::Xs,
            align: Align::Center,
            wrap:  false,
         }),
      ) {
         Ok(row) => {
            let badge = create_status_badge(Hook::DashboardHeader, &hdr_text, Some(hdr_color));
            if let Some(b) = &badge {
               row.insert(b.node(), None);
            }
            (Some(row), badge)
         },
         Err(_) => (None, None),
      }
   } else {
      (None, None)
   };

   // 5. Mount as Floating Panel on Desktop, native Page -> Dialog on Mobile
   let open_fallback = || {
      open_page("Gemini Translate", &root).or_else(|page_err| {
         log_write(
            Level::Warn,
            &format!(
               "gemini-translate: open_page failed ({page_err:?}), falling back to open_dialog"
            ),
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
      })
   };

   let (mount_res, is_floating) = if desktop_hint {
      let panel_opts = FloatingPanel {
         at:            None,
         minimized:     false,
         drag_anywhere: false,
         minimizable:   true,
         closable:      true,
         max_height:    PanelHeight::Standard,
         width:         PanelWidth::Fixed(420.0),
         min_width:     Some(360.0),
         max_width:     Some(520.0),
      };
      match open_floating_panel(
         "Gemini Translate",
         panel_opts,
         &root,
         header_tree.as_ref(),
      ) {
         Ok(m) => (Ok(m), true),
         Err(_) => (open_fallback(), false),
      }
   } else {
      (open_fallback(), false)
   };

   match mount_res {
      Ok(mounted) => {
         STATE.with_borrow_mut(|state| {
            state.dashboard = Some(DashboardNodes {
               _mount:           mounted,
               _header_root:     if is_floating { header_tree } else { None },
               is_floating,
               channel_id:       resolved_channel,
               active_tab,
               header_badge:     if is_floating { header_badge } else { None },
               tab_segmented,
               tab_pills,
               body_container,
               body_children:    built.body_children,
               feedback_node,
               channel_badge:    built.channel_badge,
               channel_model:    built.channel_model,
               auto_toggle:      built.auto_toggle,
               outgoing_toggle:  built.outgoing_toggle,
               history_label:    built.history_label,
               history_slider:   built.history_slider,
               history_pills:    built.history_pills,
               history_progress: built.history_progress,
               history_has_bar:  built.history_has_bar,
               history_btn:      built.history_btn,
               sandbox_input:    built.sandbox_input,
               sandbox_run_btn:  built.sandbox_run_btn,
               model_select:     built.model_select,
               refresh_btn:      built.refresh_btn,
               speed_btn:        built.speed_btn,
               update_btn:       built.update_btn,
               shown_models:     built.shown_models,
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

pub fn switch_dashboard_tab(tab: ActiveTab) {
   let changed = STATE.with_borrow_mut(|state| {
      state.last_tab = tab;
      if let Some(dash) = &mut state.dashboard {
         let changed = dash.active_tab != tab;
         dash.active_tab = tab;
         if let Some(seg) = &dash.tab_segmented {
            let _ = seg.update_segmented(&build_tabs_select(tab));
         }
         for (pill_tab, node) in &dash.tab_pills {
            let label = match pill_tab {
               ActiveTab::Channel => "Чат",
               ActiveTab::Translator => "Перевод",
               ActiveTab::Models => "Сервис",
            };
            let _ = node.update(&Component::Button(Button {
               label:    label.to_owned(),
               icon:     None,
               style:    ButtonStyle::Pill,
               active:   *pill_tab == tab,
               disabled: false,
            }));
         }
         changed
      } else {
         false
      }
   });
   if changed {
      rebuild_active_tab();
   }
}

/// Rebuilds only the active tab's body container in place without closing or moving the panel.
pub fn rebuild_active_tab() {
   let meta = STATE.with_borrow(|s| {
      s.dashboard
         .as_ref()
         .map(|d| (d.active_tab, d.channel_id, d.is_floating))
   });
   let Some((tab, channel_id, is_floating)) = meta else {
      return;
   };

   let options = load_current_options();
   let snapshot = capture_tab_snapshot(tab, &options, channel_id, is_floating);

   STATE.with_borrow_mut(|state| {
      let Some(dash) = &mut state.dashboard else {
         return;
      };
      clear_dashboard_body(dash);
      let built = populate_tab_from_snapshot(&dash.body_container, snapshot);
      dash.body_children = built.body_children;
      dash.channel_badge = built.channel_badge;
      dash.channel_model = built.channel_model;
      dash.auto_toggle = built.auto_toggle;
      dash.outgoing_toggle = built.outgoing_toggle;
      dash.history_label = built.history_label;
      dash.history_slider = built.history_slider;
      dash.history_pills = built.history_pills;
      dash.history_progress = built.history_progress;
      dash.history_has_bar = built.history_has_bar;
      dash.history_btn = built.history_btn;
      dash.sandbox_input = built.sandbox_input;
      dash.sandbox_run_btn = built.sandbox_run_btn;
      dash.model_select = built.model_select;
      dash.refresh_btn = built.refresh_btn;
      dash.speed_btn = built.speed_btn;
      dash.update_btn = built.update_btn;
      dash.shown_models = built.shown_models;
   });
}

/// Updates live widgets in place without disturbing text input focus or panel placement.
pub fn refresh_dashboard_status() {
   let meta = STATE.with_borrow(|s| {
      s.dashboard.as_ref().map(|d| {
         (
            d.channel_id,
            d.active_tab,
            d.history_has_bar,
            s.history_job.clone(),
         )
      })
   });
   let Some((channel_id, active_tab, had_bar, active_job)) = meta else {
      return;
   };

   if active_tab == ActiveTab::Channel && had_bar != active_job.is_some() {
      rebuild_active_tab();
   }

   let options = load_current_options();
   let (hdr_text, hdr_color) = compute_header_badge(&options, channel_id);
   let (ch_badge_text, ch_badge_color, ch_model_sub) = compute_channel_status(&options);
   let history_comp = make_history_button_component(options.history_limit, active_job.as_ref());
   let select_spec = build_model_select_spec(&options);
   let update_comp = make_update_button_component(false);

   STATE.with_borrow(|state| {
      let Some(dash) = &state.dashboard else {
         return;
      };

      if let Some(hb) = &dash.header_badge {
         update_status_badge(hb, &hdr_text, Some(hdr_color));
      }

      if let Some(cb) = &dash.channel_badge {
         update_status_badge(cb, &ch_badge_text, Some(ch_badge_color));
      }
      if let Some(cm) = &dash.channel_model {
         let _ = cm.update(&Component::Text(Text {
            value: ch_model_sub,
            style: TextStyle::Muted,
            color: None,
         }));
      }
      if let (Some(cid), Some(toggle)) = (dash.channel_id, &dash.auto_toggle) {
         let _ = toggle.update(&Component::Toggle(Toggle {
            label: LABEL_AUTO_INCOMING.to_owned(),
            on:    state.auto_channels.contains(&cid),
         }));
      }
      if let (Some(cid), Some(toggle)) = (dash.channel_id, &dash.outgoing_toggle) {
         let _ = toggle.update(&Component::Toggle(Toggle {
            label: LABEL_AUTO_OUTGOING.to_owned(),
            on:    state.outgoing_channels.contains(&cid),
         }));
      }
      if let Some(lbl) = &dash.history_label {
         let _ = lbl.update(&Component::Text(Text {
            value: format!("{} сообщ.", options.history_limit),
            style: TextStyle::Muted,
            color: None,
         }));
      }
      if let Some(slider) = &dash.history_slider {
         let _ = slider.update_slider(&build_history_slider(options.history_limit));
      }
      for (preset, pill) in &dash.history_pills {
         let _ = pill.update(&Component::Button(Button {
            label:    format!("{preset} сообщ."),
            icon:     None,
            style:    ButtonStyle::Pill,
            active:   options.history_limit == *preset,
            disabled: false,
         }));
      }
      if let (Some(job), Some(bar)) = (&state.history_job, &dash.history_progress) {
         let (frac, label) = if job.total > 0 {
            (
               job.done as f32 / job.total as f32,
               format!("Переведено {} из {}", job.done, job.total),
            )
         } else {
            (0.08, "Загрузка сообщений…".to_owned())
         };
         update_progress_node(bar, frac, &label);
      }
      if let Some(btn) = &dash.history_btn {
         let _ = btn.update(&history_comp);
      }
      if let Some(btn) = &dash.sandbox_run_btn {
         let _ = btn.update(&make_sandbox_run_component(state.sandbox.busy));
      }
      if let Some(sel) = &dash.model_select {
         let _ = sel.update_select(&select_spec);
      }
      if let Some(btn) = &dash.update_btn {
         let _ = btn.update(&update_comp);
      }
   });
}

/// Syncs all live activity indicators: header button highlight, Desktop `UserPanel`, and
/// the open floating panel / page.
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
               buttons:  vec![
                  PanelButton {
                     tag:    Hook::HeaderButton.into(),
                     label:  "Панель".to_owned(),
                     icon:   Some(Icon::Mana("PanelOpen".to_owned())),
                     active: state.dashboard.is_some(),
                  },
                  PanelButton {
                     tag:    Hook::BtnTranslateChat.into(),
                     label:  "Стоп".to_owned(),
                     icon:   Some(Icon::Mana("Trash".to_owned())),
                     active: false,
                  },
               ],
            }));
         } else if busy {
            let mut parts = Vec::new();
            if !state.in_flight_messages.is_empty() {
               parts.push(format!("вх: {}", state.in_flight_messages.len()));
            }
            if state.active_outgoing > 0 {
               parts.push(format!("исх: {}", state.active_outgoing));
            }
            if state.sandbox.busy {
               parts.push("переводчик".to_owned());
            }
            panel.update(Some(&Panel {
               image:    Some(HEADER_ICON_URL.to_owned()),
               title:    "Gemini Translate".to_owned(),
               subtitle: format!("Перевожу ({})", parts.join(" · ")),
               progress: None,
               buttons:  vec![PanelButton {
                  tag:    Hook::HeaderButton.into(),
                  label:  "Панель".to_owned(),
                  icon:   Some(Icon::Mana("PanelOpen".to_owned())),
                  active: state.dashboard.is_some(),
               }],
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

pub fn clear_sandbox_input_node() {
   STATE.with_borrow(|state| {
      if let Some(input) = state.dashboard.as_ref().and_then(|d| d.sandbox_input.as_ref()) {
         input.set_input("");
      }
   });
}
