//! Clean, redesigned Sunbird Settings schema with native `Select` language pickers
//! and dynamically populated Gemini model selector (zero duplicate diagnostic buttons).

use gemini_translate_core::{models::ModelInfo, prompt::DEFAULT_CUSTOM_PROMPT};

use crate::sunbird::plugin::settings::{self, Choice, Kind, Select, Spec, SwitchSpec, Value};

pub const BTN_OPEN_DASHBOARD: &str = "btnOpenDashboard";
pub const AUTO_MODEL_VALUE: &str = "__auto__";

pub const LANGUAGES: &[(&str, &str)] = &[
   ("Russian", "Russian — Русский"),
   ("English", "English"),
   ("Ukrainian", "Ukrainian — Українська"),
   ("German", "German — Deutsch"),
   ("Spanish", "Spanish — Español"),
   ("French", "French — Français"),
   ("Italian", "Italian — Italiano"),
   ("Portuguese", "Portuguese — Português"),
   ("Polish", "Polish — Polski"),
   ("Turkish", "Turkish — Türkçe"),
   ("Japanese", "Japanese — 日本語"),
   ("Korean", "Korean — 한국어"),
   ("Chinese", "Chinese — 中文"),
];

#[derive(Debug, Clone)]
pub struct PluginOptions {
   pub api_key:          String,
   pub extra_api_keys:   String,
   pub api_base_url:     String,
   pub target_lang:      String,
   pub smart_two_way:    bool,
   pub secondary_lang:   String,
   pub outgoing_lang:    String,
   pub outgoing_confirm: bool,
   pub context_enabled:  bool,
   pub show_model_tag:   bool,
   pub preferred_model:  String,
   pub glossary:         String,
   pub custom_prompt:    String,
}

fn language_choices() -> Vec<Choice> {
   LANGUAGES
      .iter()
      .map(|(value, label)| Choice {
         value: (*value).to_owned(),
         label: (*label).to_owned(),
      })
      .collect()
}

fn model_choices(models: &[ModelInfo]) -> Vec<Choice> {
   let mut out = vec![Choice {
      value: AUTO_MODEL_VALUE.to_owned(),
      label: "Auto (Best Available)".to_owned(),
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
   /// the `Model` picker once Gemini models have been fetched.
   pub fn define_with_models(models: &[ModelInfo]) {
      settings::define(&[
         Spec {
            key:         BTN_OPEN_DASHBOARD.to_owned(),
            title:       "✦ Open Control Panel".to_owned(),
            description: Some(
               "Channel auto-translate toggles, live model picker, speed test, and cache controls"
                  .to_owned(),
            ),
            kind:        Kind::Button(None),
         },
         // — API & Models —
         Spec {
            key:         "apiKey".to_owned(),
            title:       "Gemini API Key".to_owned(),
            description: Some(
               "Primary Google AI Studio key (masked & automatically redacted from logs)"
                  .to_owned(),
            ),
            kind:        Kind::Secret(String::new()),
         },
         Spec {
            key:         "extraApiKeys".to_owned(),
            title:       "Extra API Keys (Pool)".to_owned(),
            description: Some(
               "Optional backup keys (new line or comma separated) for automatic rotation"
                  .to_owned(),
            ),
            kind:        Kind::Multiline(String::new()),
         },
         Spec {
            key:         "preferredModel".to_owned(),
            title:       "Model".to_owned(),
            description: Some(
               "Auto picks the fastest healthy model (Flash → Lite → Pro → Gemma). Refresh models in Control Panel to populate list."
                  .to_owned(),
            ),
            kind:        Kind::Select(Select {
               options: model_choices(models),
               default: AUTO_MODEL_VALUE.to_owned(),
            }),
         },
         Spec {
            key:         "apiBaseUrl".to_owned(),
            title:       "Custom API Base URL".to_owned(),
            description: Some(
               "Optional proxy URL (leave blank for official Google Gemini v1beta)".to_owned(),
            ),
            kind:        Kind::Text(String::new()),
         },
         // — Languages —
         Spec {
            key:         "targetLang".to_owned(),
            title:       "Incoming Language".to_owned(),
            description: Some("Target language for incoming messages".to_owned()),
            kind:        Kind::Select(Select {
               options: language_choices(),
               default: "Russian".to_owned(),
            }),
         },
         Spec {
            key:         "smartTwoWay".to_owned(),
            title:       "Smart Two-Way".to_owned(),
            description: Some(
               "When manually translating a message already in Incoming Language, translate to Secondary Language"
                  .to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: true,
               holds:   None,
            }),
         },
         Spec {
            key:         "secondaryLang".to_owned(),
            title:       "Secondary Language".to_owned(),
            description: Some("Fallback target for Smart Two-Way".to_owned()),
            kind:        Kind::Select(Select {
               options: language_choices(),
               default: "English".to_owned(),
            }),
         },
         Spec {
            key:         "outgoingLang".to_owned(),
            title:       "Outgoing Language".to_owned(),
            description: Some("Target language when auto-translating your messages".to_owned()),
            kind:        Kind::Select(Select {
               options: language_choices(),
               default: "English".to_owned(),
            }),
         },
         // — Behavior & Prompt —
         Spec {
            key:         "outgoingConfirm".to_owned(),
            title:       "Confirm Before Sending".to_owned(),
            description: Some(
               "Show a preview dialog (Send Translation / Original / Cancel) before posting"
                  .to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: false,
               holds:   None,
            }),
         },
         Spec {
            key:         "contextEnabled".to_owned(),
            title:       "Dialogue Context (7 Messages)".to_owned(),
            description: Some(
               "Include recent chat messages and replied message for accurate slang and pronouns"
                  .to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: true,
               holds:   None,
            }),
         },
         Spec {
            key:         "showModelTag".to_owned(),
            title:       "Show Model & Latency Tag".to_owned(),
            description: Some(
               "Display model short name, latency, and cache badge below translations".to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: true,
               holds:   None,
            }),
         },
         Spec {
            key:         "glossary".to_owned(),
            title:       "Glossary Rules".to_owned(),
            description: Some(
               "One per line or semicolon: term (keep as-is) or source => target".to_owned(),
            ),
            kind:        Kind::Multiline(String::new()),
         },
         Spec {
            key:         "customPrompt".to_owned(),
            title:       "System Prompt".to_owned(),
            description: Some(
               "Custom instructions sent to Gemini (leave default for natural Discord chat tone)"
                  .to_owned(),
            ),
            kind:        Kind::Multiline(DEFAULT_CUSTOM_PROMPT.to_owned()),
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
         target_lang: get_text("targetLang", "Russian"),
         smart_two_way: get_bool("smartTwoWay", true),
         secondary_lang: get_text("secondaryLang", "English"),
         outgoing_lang: get_text("outgoingLang", "English"),
         outgoing_confirm: get_bool("outgoingConfirm", false),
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
