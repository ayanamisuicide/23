# Gemini Translate (`v3.1.0` · Rust WASM for Discord Phoenix)

![Gemini Translate](assets/banner.png)

**Local UI redesign:** The panel opens on «Перевод», followed by «Чат» and «Сервис».
Channel menus open «Чат» directly. Expand «Диагностика и кэш» under «Сервис»
for session metrics and cleanup. See [DESIGN.md](DESIGN.md) for Open UI references.

Interactive, cross-platform **Sunbird (`v0.8.5+`)** plugin for **Discord Phoenix**, written in pure Rust and compiled into a single WebAssembly (`.wasm`) component for **iOS, Android, Windows, macOS, and Linux**.

Strictly tuned for **RU ↔ EN**:
- **Incoming messages** → **Russian** (`RU`).
- **Outgoing messages** → **English** (`EN`).

---

## Install in Sunbird (All 5 Platforms)

1. Install **Sunbird `v0.8.5+`** from [sunbird.tools](https://sunbird.tools/).
2. Open Discord Phoenix → **Settings → Sunbird**:
   - **Desktop (`Repositories`):** add `ayanamisuicide/23` (SHA-256 verified auto-updates from the [latest GitHub Release](https://github.com/ayanamisuicide/23/releases/latest)).
   - **Android (`Install plugin → From a repository`):** add `ayanamisuicide/23`.
   - **iOS (`From a URL`):** paste:
     ```text
     https://github.com/ayanamisuicide/23/releases/latest/download/gemini-translate.wasm
     ```
3. Enable **Gemini Translate**, open its settings, and paste your [Google AI Studio](https://aistudio.google.com/apikey) Gemini API key.

---

## Original `v3.1.0` release notes (before the redesign)

- **Floating Interactive Panel on Desktop (`ui::open_floating_panel`):**
  - Draggable, minimizable overlay card over Discord chat so you watch messages translate live without closing the panel.
  - Live colored status **Badge** directly inside the floating panel header (updates even while minimized).
  - Seamless fallback to native `ui::open_page` on **iOS & Android** with touch-friendly `Pill` navigation and presets.
- **3-Tab Interactive Workspace ([`DESIGN.md`](DESIGN.md)):**
  - **`Канал`:** real native Discord switches (`Component::Toggle`), interactive history depth **Slider** (`10–50` messages, step `5` on Desktop / `15·30·50` pills on Mobile), live native **Progress** bar during chat translation, and one-click clear notes.
  - **`Перевод`:** built-in live RU ↔ EN translator with direction chips (`Авто RU↔EN`, `→ Русский`, `→ English`), instant **`В чат`** (`ui::insert_composer`), **`Копировать`**, **`Заново`**, and a **Недавние переводы** feed (last 5 translations from chat, commands, and sandbox).
  - **`Модели`:** clean semantic telemetry badges (`Ключей`, `Кэш`, `В чате`, `Лимиты`), full model dropdown, and an interactive top-8 model list where clicking a row pins/unpins it and the checkmark button runs a live latency ping on that exact model.
- **Alt+Click Instant Translate (Desktop):**
  - Hold **Alt** and left-click any message in chat to translate it immediately (or hide its translation if already translated). Toggleable in plugin settings.
- **Editable Desktop Keybinds (`settings::define_shortcuts`):**
  - Customize directly in Discord → **Settings → Sunbird → Gemini Translate**:
    - `Alt+T` — open/close floating panel
    - `Alt+Shift+I` — toggle incoming auto-translate (`→ RU`) in current channel
    - `Alt+Shift+O` — toggle outgoing auto-translate (`→ EN`) in current channel
    - `Alt+Shift+H` — translate or stop chat history
- **Slash Commands (`/tr`, `/en`, `/ru`):**
  - `/tr text:<текст> [send]` — smart RU ↔ EN (ephemeral reply by default)
  - `/en text:<текст> [send]` — translate to English (sends to chat by default)
  - `/ru text:<текст> [send]` — translate to Russian (ephemeral reply by default)
- **Dynamic Channel & Group DM Menu (`menu_children`) + Multi-Account Sync (`account_switched`):**
  - Right-click any channel or Group DM to see live `✓` active indicators, launch history translation, or open the floating panel straight for that channel.
  - Desktop `UserPanel` shows active translation progress with quick **Панель** and **Стоп** buttons.

---

## Core Translation Engine

- **Incoming & Chat History (→ Russian):** translates newest-first (10–50 configurable messages), includes embeds & forwarded snapshots, skips bots and already-Russian messages, and renders Discord markup natively (`MessageContentMarkup` with automatic `MessageContent` fallback).
- **7-Message Dialogue Context + Replies:** passes recent conversation lines and replied-to messages to Gemini for natural slang and pronouns.
- **Outgoing (→ English):** seamless Desktop `PATCH` mode (no red "failed to send" banner), optional confirmation dialog, and automatic edit translation.
- **Gemini API Pool:** multi-key rotation (`apiKey` + `extraApiKeys`), automatic ranking (`Flash → Flash-Lite → Pro → Gemma`), automatic fast `thinkingConfig` fallback, 500-entry RAM LRU cache, Discord token protection (`text_guard`), custom prompt & glossary.

---

## Workspace Architecture

```text
├── assets/
│   ├── banner.png             # 2x Retina banner (680×382)
│   └── icon-header.png        # 2x Retina header icon (64×64)
├── Cargo.toml                 # Workspace & sunbird-sdk pin (v0.8.5, opt-level = "z", LTO)
├── rust-toolchain.toml        # Nightly toolchain with rust-src + wasm32-unknown-unknown
├── .cargo/config.toml         # WASM target & build-std size optimization
├── core/                      # Zero-dependency pure Rust translation engine + unit tests
│   └── src/
│       ├── lib.rs             # Gemini API payload helpers, RU/EN constants, history clamp & preview
│       ├── text_guard.rs      # Discord token masking + RU/EN script detection
│       ├── models.rs          # Key pool parser, model filtering/ranking/pinning, thinkingConfig
│       ├── prompt.rs          # Glossary & dialogue-aware prompt builder
│       ├── context.rs         # Embed/snapshot extraction & 7-message dialogue context
│       ├── quota.rs           # Key fingerprinting, retryDelay parser & in-memory cooldowns
│       ├── cache.rs           # Bounded in-memory session LRU cache (500 entries)
│       └── json_util.rs       # Minimal zero-dependency RFC-8259 JSON codec
└── gemini-translate/          # Sunbird WASM component crate (cdylib)
    └── src/
        ├── lib.rs             # Lifecycle, gateway, outgoing, Alt+click, slash commands, dynamic menus
        ├── api.rs             # Async Gemini HTTP client, per-model health & single-model ping
        ├── settings.rs        # Russian Sunbird settings + editable Desktop shortcuts
        ├── state.rs           # RAM cache/cooldowns, recent feed, sandbox, channel toggles, UI handles
        └── ui_panel.rs        # Floating Desktop panel + Mobile page, 3-tab interactive UI, UserPanel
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
