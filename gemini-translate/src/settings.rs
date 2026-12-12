//! Declarative Sunbird Settings page + typed option reader.

use gemini_translate_core::prompt::DEFAULT_CUSTOM_PROMPT;

use crate::sunbird::plugin::settings::{self, Kind, Spec, SwitchSpec, Value};

pub const BTN_OPEN_DASHBOARD: &str = "btnOpenDashboard";
pub const BTN_REFRESH_MODELS: &str = "btnRefreshModels";
pub const BTN_SPEED_TEST: &str = "btnSpeedTest";
pub const BTN_CLEAR_CACHE: &str = "btnClearCache";
pub const BTN_RESET_COOLDOWNS: &str = "btnResetCooldowns";

#[derive(Debug, Clone)]
pub struct PluginOptions {
   pub api_key:                 String,
   pub extra_api_keys:          String,
   pub api_base_url:            String,
   pub target_lang:             String,
   pub smart_two_way:           bool,
   pub secondary_lang:          String,
   pub outgoing_lang:           String,
   pub outgoing_confirm:        bool,
   pub outgoing_prefix_enabled: bool,
   pub context_enabled:         bool,
   pub skip_bot_messages:       bool,
   pub fast_mode:               bool,
   pub show_model_tag:          bool,
   pub auto_copy:               bool,
   pub preferred_model:         String,
   pub disabled_models:         String,
   pub glossary:                String,
   pub custom_prompt:           String,
}

impl PluginOptions {
   pub fn define() {
      settings::define(&[
         Spec {
            key:         BTN_OPEN_DASHBOARD.to_owned(),
            title:       "Open Control Panel & Quotas".to_owned(),
            description: Some(
               "Channel toggles, batch history translate, key pool status, and diagnostics"
                  .to_owned(),
            ),
            kind:        Kind::Button(None),
         },
         Spec {
            key:         "apiKey".to_owned(),
            title:       "Gemini API Key".to_owned(),
            description: Some(
               "Primary Google AI Studio API key (masked & redacted from logs)".to_owned(),
            ),
            kind:        Kind::Secret(String::new()),
         },
         Spec {
            key:         "extraApiKeys".to_owned(),
            title:       "Extra API Keys (Pool)".to_owned(),
            description: Some(
               "Additional keys separated by new lines or commas for automatic quota rotation"
                  .to_owned(),
            ),
            kind:        Kind::Multiline(String::new()),
         },
         Spec {
            key:         "apiBaseUrl".to_owned(),
            title:       "Custom API Base URL".to_owned(),
            description: Some(
               "Optional proxy endpoint (leave empty for Google Gemini v1beta)".to_owned(),
            ),
            kind:        Kind::Text(String::new()),
         },
         Spec {
            key:         "targetLang".to_owned(),
            title:       "Target Language".to_owned(),
            description: Some(
               "Default language for incoming translations (e.g. Russian, English, Japanese)"
                  .to_owned(),
            ),
            kind:        Kind::Text("Russian".to_owned()),
         },
         Spec {
            key:         "smartTwoWay".to_owned(),
            title:       "Smart Two-Way Translation".to_owned(),
            description: Some(
               "When manually translating a message already in Target Language, translate to Secondary Language instead"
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
            description: Some("Fallback target for Smart Two-Way translation".to_owned()),
            kind:        Kind::Text("English".to_owned()),
         },
         Spec {
            key:         "outgoingLang".to_owned(),
            title:       "Outgoing Language".to_owned(),
            description: Some(
               "Default language when translating messages you send (and !tr prefix)".to_owned(),
            ),
            kind:        Kind::Text("English".to_owned()),
         },
         Spec {
            key:         "outgoingPrefixEnabled".to_owned(),
            title:       "Outgoing Prefixes (!en, !ru, !tr, !raw)".to_owned(),
            description: Some(
               "Trigger one-off outgoing translation with !<lang> or bypass auto-translate with !raw"
                  .to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: true,
               holds:   None,
            }),
         },
         Spec {
            key:         "outgoingConfirm".to_owned(),
            title:       "Confirm Outgoing Translation".to_owned(),
            description: Some(
               "Show a preview prompt before sending translated outgoing messages".to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: false,
               holds:   None,
            }),
         },
         Spec {
            key:         "contextEnabled".to_owned(),
            title:       "Dialogue Context (7 Messages + Replies)".to_owned(),
            description: Some(
               "Include recent chat messages and replied message as context for better slang & pronouns"
                  .to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: true,
               holds:   None,
            }),
         },
         Spec {
            key:         "skipBotMessages".to_owned(),
            title:       "Skip Bot Messages in Auto-Translate".to_owned(),
            description: Some(
               "Do not auto-translate messages sent by bots (manual translate still works)"
                  .to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: true,
               holds:   None,
            }),
         },
         Spec {
            key:         "fastMode".to_owned(),
            title:       "Fast Mode (Minimal Thinking)".to_owned(),
            description: Some(
               "Disables or minimizes Gemini thinking budget for lower translation latency"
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
               "Display model short name, latency, and cache badge next to inline translations"
                  .to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: true,
               holds:   None,
            }),
         },
         Spec {
            key:         "autoCopy".to_owned(),
            title:       "Auto-Copy Manual Translations".to_owned(),
            description: Some(
               "Automatically copy manually translated text to clipboard".to_owned(),
            ),
            kind:        Kind::Switch(SwitchSpec {
               default: false,
               holds:   None,
            }),
         },
         Spec {
            key:         "preferredModel".to_owned(),
            title:       "Pinned Model (Optional)".to_owned(),
            description: Some(
               "Force a specific model first, e.g. gemini-2.5-flash (empty = automatic ranking)"
                  .to_owned(),
            ),
            kind:        Kind::Text(String::new()),
         },
         Spec {
            key:         "disabledModels".to_owned(),
            title:       "Disabled Models".to_owned(),
            description: Some("Comma-separated model IDs to skip during rotation".to_owned()),
            kind:        Kind::Text(String::new()),
         },
         Spec {
            key:         "glossary".to_owned(),
            title:       "Glossary Rules".to_owned(),
            description: Some(
               "One per line or semicolon: term (keep untranslated) or source => target"
                  .to_owned(),
            ),
            kind:        Kind::Multiline(String::new()),
         },
         Spec {
            key:         "customPrompt".to_owned(),
            title:       "System Prompt".to_owned(),
            description: Some("Instructions sent to Gemini for every translation".to_owned()),
            kind:        Kind::Multiline(DEFAULT_CUSTOM_PROMPT.to_owned()),
         },
         Spec {
            key:         BTN_REFRESH_MODELS.to_owned(),
            title:       "Refresh Gemini Models".to_owned(),
            description: Some("Fetch available text models from Gemini API now".to_owned()),
            kind:        Kind::Button(None),
         },
         Spec {
            key:         BTN_SPEED_TEST.to_owned(),
            title:       "Run Speed Test".to_owned(),
            description: Some("Test active API key & top model latency".to_owned()),
            kind:        Kind::Button(None),
         },
         Spec {
            key:         BTN_RESET_COOLDOWNS.to_owned(),
            title:       "Reset Model Cooldowns".to_owned(),
            description: Some(
               "Clear rate-limit cooldowns, daily exhausted flags, and no-quota markers"
                  .to_owned(),
            ),
            kind:        Kind::Button(None),
         },
         Spec {
            key:         BTN_CLEAR_CACHE.to_owned(),
            title:       "Clear Translation Cache".to_owned(),
            description: Some(
               "Delete cached translations and remove active inline overlays".to_owned(),
            ),
            kind:        Kind::Button(None),
         },
      ]);
   }

   #[must_use]
   pub fn load() -> Self {
      Self {
         api_key:                 get_text("apiKey", ""),
         extra_api_keys:          get_text("extraApiKeys", ""),
         api_base_url:            get_text("apiBaseUrl", ""),
         target_lang:             get_text("targetLang", "Russian"),
         smart_two_way:           get_bool("smartTwoWay", true),
         secondary_lang:          get_text("secondaryLang", "English"),
         outgoing_lang:           get_text("outgoingLang", "English"),
         outgoing_confirm:        get_bool("outgoingConfirm", false),
         outgoing_prefix_enabled: get_bool("outgoingPrefixEnabled", true),
         context_enabled:         get_bool("contextEnabled", true),
         skip_bot_messages:       get_bool("skipBotMessages", true),
         fast_mode:               get_bool("fastMode", true),
         show_model_tag:          get_bool("showModelTag", true),
         auto_copy:               get_bool("autoCopy", false),
         preferred_model:         get_text("preferredModel", ""),
         disabled_models:         get_text("disabledModels", ""),
         glossary:                get_text("glossary", ""),
         custom_prompt:           get_text("customPrompt", DEFAULT_CUSTOM_PROMPT),
      }
   }

   #[must_use]
   pub fn disabled_model_set(&self) -> std::collections::HashSet<String> {
      self.disabled_models
         .split([',', ';', '\n', '\r'])
         .map(|s| s.trim().trim_start_matches("models/").to_owned())
         .filter(|s| !s.is_empty())
         .collect()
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
