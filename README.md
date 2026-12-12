# Gemini Translate (`v2.1.0` · Rust WASM for Discord Phoenix)

Lean, cross-platform **Sunbird** plugin for **Discord Phoenix** (Discord's native Rust client), written in pure Rust and compiled into a single WebAssembly (`.wasm`) component for **iOS, Android, Windows, macOS, and Linux**.

---

## Install in Sunbird (All 5 Platforms)

1. Install **Sunbird** from [sunbird.tools](https://sunbird.tools/) (iOS IPA patcher, Android APK/Morphe, Windows, macOS, Linux).
2. Open Discord Phoenix → **Settings → Sunbird**:
   - **iOS / Android (`From a URL`):** paste:
     ```text
     https://raw.githubusercontent.com/ayanamisuicide/23/dev/dist/gemini-translate.wasm
     ```
   - **Desktop (`Repositories`):** add repository `ayanamisuicide/23` (uses `external.json` from the [latest GitHub Release](https://github.com/ayanamisuicide/23/releases/latest) with SHA-256 verification and auto-updates).
3. Enable **Gemini Translate**, open its settings, and paste your [Google AI Studio](https://aistudio.google.com/apikey) Gemini API key.

---

## Features

- **Single Cross-Platform Rust WASM Component:** runs natively on iOS, Android, Windows, macOS, and Linux with zero external dependencies in `core`.
- **Clean Native Settings & Control Panel:**
  - Native `Select` pickers for Incoming, Secondary, and Outgoing languages + a dynamically populated Gemini model selector.
  - Chat header button opens the **Control Panel** (`ui::open_dialog`) with per-channel auto-translate toggles, live model switcher, Refresh Models, Speed Test, Reset Cooldowns, and Clear Cache.
  - Desktop right-click channel menu for instant Incoming / Outgoing auto-translate toggles.
- **Incoming Translation:**
  - **Translate (Gemini)** and conditional **Clear Translation** message actions.
  - Inline rendering below messages (`MessageContentMarkup` / `MessageContent`) with optional model & latency tag.
  - **Smart Two-Way:** manually translating a message already in your Incoming Language automatically translates it to Secondary Language.
  - Auto-translate incoming messages and **edits** per channel (always skips bots in auto-translate), including **embeds** and **forwarded snapshots**.
- **7-Message Dialogue Context + Replies:** includes recent chat messages and replied-to messages for natural slang, pronouns, and references.
- **Cross-Platform Outgoing Translation (Works on iOS too):**
  - Per-channel outgoing auto-translate with optional **Confirm Before Sending** preview dialog (`Send Translation / Send Original / Cancel`).
  - Automatically translates edits to your own outgoing messages.
- **Smart Gemini Engine:**
  - API key pool rotation (`apiKey` + `extraApiKeys`), automatic model ranking (`Flash → Flash-Lite → Pro → Gemma`), always-on fast thinking config with automatic fallback, lightweight in-memory cooldowns & RAM LRU cache.
  - Discord token guard (`text_guard`) preserving code blocks, inline code, custom emojis, mentions, channels, timestamps, and URLs.
  - Customizable **System Prompt**, **Glossary Rules**, and optional **Custom API Base URL**.

---

## Workspace Architecture

```text
├── Cargo.toml                 # Workspace & sunbird-sdk pin (opt-level = "z", LTO)
├── rust-toolchain.toml        # Nightly toolchain with rust-src + wasm32-unknown-unknown
├── .cargo/config.toml         # WASM target & build-std size optimization
├── core/                      # Zero-dependency pure Rust translation engine + unit tests
│   └── src/
│       ├── lib.rs             # Gemini API payload helpers & error classifier
│       ├── text_guard.rs      # Discord token masking + conservative language detection
│       ├── models.rs          # Key pool parser, model filtering/ranking/pinning, thinkingConfig
│       ├── prompt.rs          # Glossary & dialogue-aware prompt builder
│       ├── context.rs         # Embed/snapshot extraction & 7-message dialogue context
│       ├── quota.rs           # Key fingerprinting, retryDelay parser & in-memory cooldowns
│       ├── cache.rs           # Bounded in-memory session LRU cache (500 entries)
│       └── json_util.rs       # Minimal zero-dependency RFC-8259 JSON codec
└── gemini-translate/          # Sunbird WASM component crate (cdylib)
    └── src/
        ├── lib.rs             # Plugin lifecycle, gateway, outgoing, message & channel menus
        ├── api.rs             # Async Gemini HTTP client over sunbird::plugin::http
        ├── settings.rs        # Redesigned native Settings with language & model Select pickers
        ├── state.rs           # RAM cache/cooldowns, dialogue ring buffer, channel toggles
        └── ui_panel.rs        # Redesigned Control Panel dialog & chat header button
```

---

## Local Development

```bash
# Run core unit tests natively
cargo +stable test -p gemini-translate-core --target x86_64-unknown-linux-gnu

# Run Clippy on core
cargo +stable clippy -p gemini-translate-core --target x86_64-unknown-linux-gnu --all-targets -- -D warnings

# Pack the cross-platform Sunbird WASM component (requires wasm-opt + plugin-pack)
plugin-pack gemini-translate --out dist
```
