# Gemini Translate (`v2.0.0` · Rust WASM for Discord Phoenix)

Cross-platform **Sunbird** plugin for **Discord Phoenix** (Discord's native Rust client), written in pure Rust and compiled into a single WebAssembly (`.wasm`) component that runs natively on **iOS, Android, Windows, macOS, and Linux**.

---

## Install in Sunbird (All 5 Platforms)

1. Install **Sunbird** for your platform from [sunbird.tools](https://sunbird.tools/) (iOS IPA patcher, Android APK/Morphe, Windows, macOS, Linux).
2. Open Discord Phoenix → **Settings → Sunbird → Repositories**.
3. Add repository:
   ```text
   ayanamisuicide/23
   ```
   *(Or install `gemini-translate.wasm` directly from the [latest GitHub Release](https://github.com/ayanamisuicide/23/releases/latest).)*
4. Enable **Gemini Translate**, open its settings, and paste your [Google AI Studio](https://aistudio.google.com/apikey) Gemini API key.

---

## Features

- **100% Native Cross-Platform Rust WASM (`sunbird-sdk`):** one `.wasm` binary for iOS, Android, Windows, macOS, and Linux.
- **API Key Pool & Smart Model Rotation:** supports multiple comma/newline-separated Gemini API keys (`extraApiKeys`), automatic ranking (`Flash` → `Flash-Lite` → `Pro` → `Gemma`), model pinning (`preferredModel`), per-`(key, model)` rate-limit cooldowns, and pure-Rust Pacific Time daily quota tracking.
- **Incoming Translation:**
  - Long-press / right-click **Translate (Gemini)** and **Clear Translation** message actions.
  - Inline rendering below messages (`MessageContentMarkup` with automatic fallback to `MessageContent`), optional model/latency/cache tag.
  - Auto-translate incoming messages per channel, including **edited messages**, **embeds**, and **forwarded snapshots**.
  - **Smart Two-Way:** manually translating a message already in your Target Language automatically translates it into your Secondary Language.
- **7-Message Dialogue Context + Replies:** includes recent channel messages and replied-to messages as context for slang, pronouns, and references.
- **Cross-Platform Outgoing Translation (Works on iOS too!):**
  - Auto-translate outgoing messages per channel, plus one-off prefixes (`!en`, `!ru`, `!uk`, `!de`, `!es`, `!fr`, `!it`, `!pt`, `!pl`, `!ja`, `!ko`, `!zh`, `!tr`) and bypass prefixes (`!raw`, `!`).
  - Optional preview & confirmation dialog before sending (`outgoingConfirm`).
  - Translates edits to your own outgoing messages automatically.
- **Discord Token Guard:** preserves fenced code blocks, inline code, custom emojis, mentions, channels, timestamps, and URLs with balanced parentheses (`[[T0]]` masking).
- **Native Control Panel (`ui::open_dialog`):**
  - Header button in chat, Settings button, or `/gt status`.
  - Quick channel toggles (incoming / outgoing), **Translate Last 20 Messages** batch JSON mode, live quota status, Refresh Models, Speed Test, Reset Cooldowns, and Clear Cache.
- **Slash Commands:**
  - `/tr text:<...> [lang:<...>] [send:true|false]`
  - `/gt auto` · `/gt out` · `/gt history [count]` · `/gt status` · `/gt refresh` · `/gt clear`

---

## Workspace Architecture

```text
├── Cargo.toml                 # Workspace & sunbird-sdk pin (release opt-level = "z", LTO)
├── rust-toolchain.toml        # Nightly toolchain with rust-src + wasm32-unknown-unknown
├── .cargo/config.toml         # WASM target & build-std size optimization
├── core/                      # Zero-dependency pure Rust translation engine + unit tests
│   └── src/
│       ├── lib.rs             # Gemini API payload builders & error classifier
│       ├── text_guard.rs      # Discord token masking + conservative language detection
│       ├── models.rs          # Key parsing, model filtering, ranking, pinning, thinkingConfig
│       ├── prompt.rs          # Glossary, dialogue prompts, batch chunking & JSON parser
│       ├── outgoing.rs        # Prefix & auto-channel outgoing parser
│       ├── context.rs         # Embed/snapshot extraction & 7-message dialogue context
│       ├── quota.rs           # Key fingerprinting, Pacific DST math, cooldowns & RPD
│       ├── cache.rs           # Bounded persistent LRU translation cache (500 entries)
│       └── json_util.rs       # Minimal zero-dependency RFC-8259 JSON parser/writer
└── gemini-translate/          # Sunbird WASM component crate (cdylib)
    └── src/
        ├── lib.rs             # Plugin lifecycle, gateway, outgoing, commands, message actions
        ├── api.rs             # Async Gemini HTTP client over sunbird::plugin::http
        ├── settings.rs        # Declarative Sunbird settings schema & action buttons
        ├── state.rs           # Persistent storage, ring buffer, overlays, deferred queue
        └── ui_panel.rs        # Native Control Panel dialog, result dialog, header button
```

---

## Local Development

```bash
# Run zero-dependency core unit tests natively
cargo +stable test -p gemini-translate-core --target x86_64-unknown-linux-gnu

# Run Clippy on core
cargo +stable clippy -p gemini-translate-core --target x86_64-unknown-linux-gnu --all-targets -- -D warnings

# Pack the cross-platform Sunbird WASM component (requires wasm-opt + plugin-pack)
plugin-pack gemini-translate --out dist
```
