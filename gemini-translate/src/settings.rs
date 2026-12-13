//! Minimal, clean Sunbird Settings schema (hardcoded RU incoming / EN outgoing).

use gemini_translate_core::{models::ModelInfo, prompt::DEFAULT_CUSTOM_PROMPT};

use crate::sunbird::plugin::{
   settings::{self, Choice, Kind, Select, Spec, SwitchSpec, Value},
   types::Icon,
};

pub const BTN_OPEN_DASHBOARD: &str = "btnOpenDashboard";
pub const AUTO_MODEL_VALUE: &str = "__auto__";

#[derive(Debug, Clone)]
pub struct PluginOptions {
   pub api_key:                   String,
   pub extra_api_keys:            String,
   pub api_base_url:              String,
   pub smart_two_way:             bool,
   pub outgoing_confirm:          bool,
   pub seamless_desktop_outgoing: bool,
   pub context_enabled:           bool,
   pub show_model_tag:            bool,
   pub preferred_model:           String,
   pub glossary:                  String,
   pub custom_prompt:             String,
}

fn model_choices(models: &[ModelInfo]) -> Vec<Choice> {
   let mut out = vec![Choice {
      value: AUTO_MODEL_VALUE.to_owned(),
      label: "✦ Auto (Best Available)".to_owned(),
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
   /// the `Model` selector once Gemini models have been loaded.
   pub fn define_with_models(models: &[ModelInfo]) {
      settings::define(&[
         Spec {
            key:         BTN_OPEN_DASHBOARD.to_owned(),
            title:       "✦ Открыть панель Gemini Translate".to_owned(),
            description: Some(
               "Автоперевод чата (входящие → RU, исходящие → EN), перевод истории и диагностика"
                  .to_owned(),
            ),
            kind:        Kind::Button(Some(Icon::Mana("PuzzlePiecePlus".to_owned()))),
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
               "Auto выбирает самую быструю доступную модель (Flash → Lite → Pro → Gemma)"
                  .to_owned(),
            ),
            kind:        Kind::Select(Select {
               options: model_choices(models),
               default: AUTO_MODEL_VALUE.to_owned(),
            }),
         },
         Spec {
            key:         "smartTwoWay".to_owned(),
            title:       "Умный RU ↔ EN при ручном переводе".to_owned(),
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
            title:       "Бесшовная отправка на ПК (без плашки ошибки)".to_owned(),
            description: Some(
               "На Desktop переводит через мгновенное редактирование вместо отмены запроса, чтобы не мигала красная ошибка «не отправлено»"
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
               "Учитывает последние сообщения чата и реплай для точного сленга и местоимений"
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

   #[must_use]
   pub fn load(pinned_override: Option<&str>) -> Self {
      let raw_model = pinned_override
         .map(str::to_owned)
         .unwrap_or_else(|| get_text("preferredModel", AUTO_MODEL_VALUE));
      let preferred_model = if raw_model == AUTO_MODEL_VALUE {
         String::new()
      } else {
         raw_model
      };

      Self {
         api_key: get_text("apiKey", ""),
         extra_api_keys: get_text("extraApiKeys", ""),
         api_base_url: get_text("apiBaseUrl", ""),
         smart_two_way: get_bool("smartTwoWay", true),
         outgoing_confirm: get_bool("outgoingConfirm", false),
         seamless_desktop_outgoing: get_bool("seamlessDesktopOutgoing", true),
         context_enabled: get_bool("contextEnabled", true),
         show_model_tag: get_bool("showModelTag", true),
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
