//! Sunbird Settings & customizable Desktop keybinds schema (strictly RU <-> EN).

use gemini_translate_core::{
   DEFAULT_HISTORY_LIMIT, clamp_history_limit, models::ModelInfo, prompt::DEFAULT_CUSTOM_PROMPT,
};

use crate::sunbird::plugin::{
   settings::{
      self, Choice, Keys as ShortcutKeys, Kind, Select, Shortcut as SettingShortcut, Spec,
      SwitchSpec, Value,
   },
   types::Icon,
};

pub const BTN_OPEN_DASHBOARD: &str = "btnOpenDashboard";
pub const AUTO_MODEL_VALUE: &str = "__auto__";

pub const SHORTCUT_TOGGLE_PANEL: &str = "shortcutTogglePanel";
pub const SHORTCUT_TOGGLE_INCOMING: &str = "shortcutToggleIncoming";
pub const SHORTCUT_TOGGLE_OUTGOING: &str = "shortcutToggleOutgoing";
pub const SHORTCUT_TRANSLATE_CHAT: &str = "shortcutTranslateChat";

#[derive(Debug, Clone)]
pub struct PluginOptions {
   pub api_key:                   String,
   pub extra_api_keys:            String,
   pub api_base_url:              String,
   pub smart_two_way:             bool,
   pub alt_click_translate:       bool,
   pub outgoing_confirm:          bool,
   pub seamless_desktop_outgoing: bool,
   pub context_enabled:           bool,
   pub show_model_tag:            bool,
   pub history_limit:             usize,
   pub preferred_model:           String,
   pub glossary:                  String,
   pub custom_prompt:             String,
}

fn model_choices(models: &[ModelInfo]) -> Vec<Choice> {
   let mut out = vec![Choice {
      value: AUTO_MODEL_VALUE.to_owned(),
      label: "Авто (быстрая)".to_owned(),
   }];
   for m in models {
      let label = if m.display_name.is_empty() || m.display_name == m.short_id {
         m.short_id.clone()
      } else {
         format!("{} ({})", m.display_name, m.short_id)
      };
      out.push(Choice {
         value: m.short_id.clone(),
         label,
      });
   }
   out
}

impl PluginOptions {
   /// Registers or refreshes the settings page. Calling again dynamically updates
   /// the model picker once Gemini models have been loaded.
   pub fn define_with_models(models: &[ModelInfo]) {
      settings::define(&[
         Spec {
            key:         BTN_OPEN_DASHBOARD.to_owned(),
            title:       "Открыть панель управления".to_owned(),
            description: Some(
               "Плавающая панель на ПК или экран на телефоне: канал, живой перевод и модели"
                  .to_owned(),
            ),
            kind:        Kind::Button(Some(Icon::Mana("PanelOpen".to_owned()))),
         },
         Spec {
            key:         "apiKey".to_owned(),
            title:       "Gemini API Key".to_owned(),
            description: Some(
               "Основной ключ Google AI Studio (скрыт на экране и вырезается из логов)".to_owned(),
            ),
            kind:        Kind::Secret(String::new()),
         },
         Spec {
            key:         "extraApiKeys".to_owned(),
            title:       "Дополнительные API-ключи (пул)".to_owned(),
            description: Some(
               "Резервные ключи через новую строку или запятую для авто-ротации".to_owned(),
            ),
            kind:        Kind::Multiline(String::new()),
         },
         Spec {
            key:         "preferredModel".to_owned(),
            title:       "Модель Gemini".to_owned(),
            description: Some(
               "Авто выбирает быструю доступную модель (Flash → Lite → Pro → Gemma)".to_owned(),
            ),
            kind:        Kind::Select(Select {
               options: model_choices(models),
               default: AUTO_MODEL_VALUE.to_owned(),
            }),
         },
         Spec {
            key:         "historyLimit".to_owned(),
            title:       "Глубина перевода чата (10–50)".to_owned(),
            description: Some(
               "Сколько последних сообщений переводить по кнопке «Перевести чат»".to_owned(),
            ),
            kind:        Kind::Number(DEFAULT_HISTORY_LIMIT as f64),
         },
         Spec {
            key:         "altClickTranslate".to_owned(),
            title:       "Alt+клик по сообщению (ПК)".to_owned(),
            description: Some(
               "Зажми Alt и кликни по сообщению, чтобы мгновенно перевести или скрыть перевод"
                  .to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: true,
               holds:   None,
            }),
         },
         Spec {
            key:         "smartTwoWay".to_owned(),
            title:       "Двусторонний RU ↔ EN вручную".to_owned(),
            description: Some(
               "Если вручную перевести русское сообщение — переведёт на английский".to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: true,
               holds:   None,
            }),
         },
         Spec {
            key:         "seamlessDesktopOutgoing".to_owned(),
            title:       "Отправка на ПК через редактирование".to_owned(),
            description: Some(
               "На Desktop переводит через быстрое редактирование без ошибки «не отправлено»"
                  .to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: true,
               holds:   None,
            }),
         },
         Spec {
            key:         "outgoingConfirm".to_owned(),
            title:       "Подтверждать исходящий перевод (→ EN)".to_owned(),
            description: Some(
               "Показывать превью (Отправить перевод / Оригинал / Отмена) перед отправкой"
                  .to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: false,
               holds:   None,
            }),
         },
         Spec {
            key:         "contextEnabled".to_owned(),
            title:       "Контекст диалога (7 сообщений)".to_owned(),
            description: Some(
               "Учитывает последние сообщения чата и ответ для точного сленга и местоимений"
                  .to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: true,
               holds:   None,
            }),
         },
         Spec {
            key:         "showModelTag".to_owned(),
            title:       "Показывать модель и задержку".to_owned(),
            description: Some(
               "Компактная подпись с моделью и временем ответа под переводом".to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: true,
               holds:   None,
            }),
         },
         Spec {
            key:         "glossary".to_owned(),
            title:       "Глоссарий".to_owned(),
            description: Some(
               "По одному на строку или через «;»: термин (не переводить) или исходник => перевод"
                  .to_owned(),
            ),
            kind:        Kind::Multiline(String::new()),
         },
         Spec {
            key:         "customPrompt".to_owned(),
            title:       "Системный промпт".to_owned(),
            description: Some(
               "Инструкции для Gemini (по умолчанию настроен под живой Discord-чат)".to_owned(),
            ),
            kind:        Kind::Multiline(DEFAULT_CUSTOM_PROMPT.to_owned()),
         },
         Spec {
            key:         "apiBaseUrl".to_owned(),
            title:       "Кастомный API Base URL".to_owned(),
            description: Some(
               "Опциональный прокси (оставь пустым для официального Google Gemini v1beta)"
                  .to_owned(),
            ),
            kind:        Kind::Text(String::new()),
         },
      ]);
   }

   /// Registers editable Desktop keyboard shortcuts shown directly on the plugin settings page.
   /// Phones ignore this call gracefully.
   pub fn define_shortcuts() {
      settings::define_shortcuts(&[
         SettingShortcut {
            key:         SHORTCUT_TOGGLE_PANEL.to_owned(),
            title:       "Панель Gemini Translate".to_owned(),
            description: Some("Открыть или закрыть плавающую панель поверх чата".to_owned()),
            default:     ShortcutKeys {
               key:   "T".to_owned(),
               ctrl:  false,
               shift: false,
               alt:   true,
            },
         },
         SettingShortcut {
            key:         SHORTCUT_TOGGLE_INCOMING.to_owned(),
            title:       "Автоперевод входящих (→ RU)".to_owned(),
            description: Some("Переключить автоперевод входящих в открытом канале".to_owned()),
            default:     ShortcutKeys {
               key:   "I".to_owned(),
               ctrl:  false,
               shift: true,
               alt:   true,
            },
         },
         SettingShortcut {
            key:         SHORTCUT_TOGGLE_OUTGOING.to_owned(),
            title:       "Автоперевод исходящих (→ EN)".to_owned(),
            description: Some("Переключить автоперевод исходящих в открытом канале".to_owned()),
            default:     ShortcutKeys {
               key:   "O".to_owned(),
               ctrl:  false,
               shift: true,
               alt:   true,
            },
         },
         SettingShortcut {
            key:         SHORTCUT_TRANSLATE_CHAT.to_owned(),
            title:       "Перевести историю чата".to_owned(),
            description: Some(
               "Запустить или остановить перевод последних сообщений открытого канала".to_owned(),
            ),
            default:     ShortcutKeys {
               key:   "H".to_owned(),
               ctrl:  false,
               shift: true,
               alt:   true,
            },
         },
      ]);
   }

   #[must_use]
   pub fn load(pinned_override: Option<&str>, history_limit_override: Option<usize>) -> Self {
      let raw_model = pinned_override
         .map(str::to_owned)
         .unwrap_or_else(|| get_text("preferredModel", AUTO_MODEL_VALUE));
      let preferred_model = if raw_model == AUTO_MODEL_VALUE {
         String::new()
      } else {
         raw_model
      };

      let history_limit = clamp_history_limit(
         history_limit_override.unwrap_or_else(|| get_usize("historyLimit", DEFAULT_HISTORY_LIMIT)),
      );

      Self {
         api_key: get_text("apiKey", ""),
         extra_api_keys: get_text("extraApiKeys", ""),
         api_base_url: get_text("apiBaseUrl", ""),
         smart_two_way: get_bool("smartTwoWay", true),
         alt_click_translate: get_bool("altClickTranslate", true),
         outgoing_confirm: get_bool("outgoingConfirm", false),
         seamless_desktop_outgoing: get_bool("seamlessDesktopOutgoing", true),
         context_enabled: get_bool("contextEnabled", true),
         show_model_tag: get_bool("showModelTag", true),
         history_limit,
         preferred_model,
         glossary: get_text("glossary", ""),
         custom_prompt: get_text("customPrompt", DEFAULT_CUSTOM_PROMPT),
      }
   }
}

fn get_text(key: &str, default: &str) -> String {
   match settings::get(key) {
      Value::Text(t) => t,
      _ => default.to_owned(),
   }
}

fn get_bool(key: &str, default: bool) -> bool {
   match settings::get(key) {
      Value::Switch(b) => b,
      _ => default,
   }
}

fn get_usize(key: &str, default: usize) -> usize {
   match settings::get(key) {
      Value::Number(n) if n.is_finite() && n >= 0.0 => n.round() as usize,
      _ => default,
   }
}
