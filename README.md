# Gemini Translate (`v2.4.0` · Rust WASM for Discord Phoenix)

![Gemini Translate](assets/banner.png)

Native, cross-platform **Sunbird** plugin for **Discord Phoenix** (Discord's native Rust client), written in pure Rust and compiled into a single WebAssembly (`.wasm`) component for **iOS, Android, Windows, macOS, and Linux**.

Strictly tuned for **RU ↔ EN**:
- **Incoming messages** → always **Russian** (`RU`).
- **Outgoing messages** → always **English** (`EN`).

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

- **Native iOS-First UI (`ui::open_page`), Live Activity Indicators & In-Plugin Update Checker:**
  - Retina chat header icon (`assets/icon-header.png`, highlights when translating) & full-screen native Discord Phoenix page with frosted-glass hero banner (`assets/banner.png`), color-coded live status badge, dark rounded status card with live active-process counter, native grouped settings cards, symmetric 2×2 action grid with verified Discord Mana icons, and live colored feedback strip.
  - **Desktop Live Activity Panel (`UserPanel`):** shows active incoming/outgoing counts and a native progress bar + **Stop** button while translating chat history, and auto-hides when idle.
  - Built-in GitHub Releases update checker (runs quietly at startup + on demand) with a one-tap **Copy Update Link (`From a URL`)** button for iOS.
  - Zero language clutter: incoming is hardcoded to **Russian**, outgoing is hardcoded to **English**.
- **Incoming & Full-Chat Translation (→ Russian):**
  - **Translate Entire Chat (last 30 messages):** runs automatically when enabling auto-translate in a channel or on demand from the panel / Desktop channel menu, newest-first so visible messages translate immediately.
  - **Перевести (RU ↔ EN)**, conditional **Скопировать перевод** (clean text without metadata), and conditional **Убрать перевод** message actions with native Mana icons.
  - Inline rendering below messages (`MessageContentMarkup` / `MessageContent`) with Blurple loading indicator (`✦ Перевожу…`), error highlighting, and optional compact model & latency tag.
  - **Smart Two-Way:** manually translating a Russian message automatically translates it to English.
  - Auto-translate incoming messages and **edits** per channel (always skips bots and already-Russian messages), including **embeds** and **forwarded snapshots**.
- **7-Message Dialogue Context + Replies:** includes recent chat messages and replied-to messages for natural slang, pronouns, and references.
- **Seamless Outgoing Translation (→ English, Desktop & iOS):**
  - **Seamless Desktop mode (default):** translates via instant `PATCH` so Discord Desktop never shows the red "message failed to send" error banner.
  - Optional confirmation sheet before sending (`Отправить перевод / Отправить оригинал / Отмена`) and automatic translation of edits to your own outgoing messages.
- **Smart Gemini Engine:**
  - API key pool rotation (`apiKey` + `extraApiKeys`), automatic model ranking (`Flash → Flash-Lite → Pro → Gemma`), always-on fast thinking config with automatic fallback, lightweight RAM-only cooldowns & 500-entry LRU cache.
  - Discord token guard (`text_guard`) preserving code blocks, inline code, custom emojis, mentions, channels, timestamps, and URLs.
  - Customizable **System Prompt**, **Glossary Rules**, and optional **Custom API Base URL**.

---

## Workspace Architecture

```text
├── assets/
│   ├── banner.png             # 2x Retina frosted-glass dark hero banner (680×382)
│   └── icon-header.png        # 2x Retina Gemini sparkle header icon (64×64)
├── Cargo.toml                 # Workspace & sunbird-sdk pin (opt-level = "z", LTO)
├── rust-toolchain.toml        # Nightly toolchain with rust-src + wasm32-unknown-unknown
├── .cargo/config.toml         # WASM target & build-std size optimization
├── core/                      # Zero-dependency pure Rust translation engine + unit tests
│   └── src/
│       ├── lib.rs             # Gemini API payload helpers, RU/EN constants & error classifier
│       ├── text_guard.rs      # Discord token masking + RU/EN script detection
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
        ├── settings.rs        # Clean Russian Sunbird settings (no language pickers)
        ├── state.rs           # RAM cache/cooldowns, dialogue ring buffer, channel toggles
        └── ui_panel.rs        # Native iOS-first open_page dashboard & Retina header button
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
