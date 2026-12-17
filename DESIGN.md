# Gemini Translate — Design System (`DESIGN.md`, v3.0.0)

Craft guidelines adapted to **Discord Phoenix / Sunbird `v0.8.5+` (`wit/ui.wit`)**: non-blocking desktop floating surfaces, tactile interactive controls, semantic status badges, and graceful mobile degradation.

## Core Principles

1. **Non-Blocking Floating Workspace on Desktop**
   - On Desktop (`Windows`, `macOS`, `Linux`), the control panel opens as a draggable, minimizable floating panel (`ui::open_floating_panel`, `396px` wide, `min 360px`, `max 460px`, `PanelHeight::Standard`) so the chat stays visible while messages translate underneath.
   - Its floating header carries a live semantic `Badge` (`ГОТОВ`, `→ RU ВКЛ`, `12/30`, `НЕТ КЛЮЧА`) that continues updating even when the panel is collapsed (`–`).
   - Clicking the chat header button or pressing `Alt+T` toggles the panel cleanly; switching channels updates the panel in place without losing its screen position.
   - On Mobile (`iOS` / `Android`), the exact same tabbed tree falls back cleanly to `ui::open_page` (then `ui::open_dialog`) with touch-friendly `ButtonStyle::Pill` controls and zero `Icon::Svg`.

2. **3-Tab Information Architecture (In-Place Body Swap)**
   - **Navigation:** `Node::create_segmented` on Desktop, `ButtonStyle::Pill` row on Mobile. Switching tabs replaces only `body_container` children so the floating card never closes or jumps.
   - **`Канал`:** live status badge + active model label, native Discord `Component::Toggle` switches (`Входящие → Русский`, `Исходящие → English`), interactive history depth `Slider` (`10..=50`, step `5`, labeled ticks) or Mobile pill presets (`15`, `30`, `50`), native `Progress` bar while running, and lead action row (`Перевести последние N` + icon-only `Скрыть переводы в чате` with tooltip).
   - **`Перевод`:** live RU ↔ EN translator workbench with direction pills (`Авто RU↔EN`, `→ Русский`, `→ English`), multiline `Component::Input`, instant result badges + one-click **`В чат`** (`ui::insert_composer`) / **`Копировать`** / **`Заново`**, and a scrollable **Недавние переводы** feed (last 5 translations with instant insert/copy icons).
   - **`Модели`:** visual telemetry `Badge` strip (`Ключей`, `Кэш`, `В чате`, `Лимиты`) replacing raw monospace dumps, full `Select` dropdown, interactive top-8 model list (click row to pin/unpin, right badge shows `ЗАКРЕПЛЕНА`/`АВТО`/`КД`/`ЛИМИТ`, icon button runs a live ping-test on that exact model), compact tools row, and update checker.

3. **Zero AI Slop & Crisp Copy**
   - Plain Russian labels with no decorative symbols (`✦`, `●`), no exclamation spam, and concise 1–2 word button labels (`Обновить`, `Тест`, `Сброс`, `Очистить`, `В чат`).
   - Icon-only `ButtonStyle::Icon` controls always supply a descriptive `label` so Discord Desktop renders native hover tooltips.

4. **Semantic Color Tokens**
   - `OK` (`0x23A55A`) — ready state, active auto-translate, successful test, healthy keys.
   - `ACCENT` (`0x5865F2` / `0x8B9BFF`) — Blurple active translation, pinned model, progress, cache badge.
   - `WARN` (`0xF0B232`) — missing API key, active cooldown, fallback warning.
   - `ERROR` (`0xF23F43`) — exhausted model, failed API call, destructive clear action.

5. **Zero-Friction In-Chat Interactions**
   - **Alt+click** on Desktop messages (`add_message_click` + `keys_held`) instantly translates or hides the translation note.
   - **Editable Keybinds** (`settings::define_shortcuts`) live right inside the plugin settings page (`Alt+T`, `Alt+Shift+I`, `Alt+Shift+O`, `Alt+Shift+H`).
   - **Slash Commands** (`/tr`, `/en`, `/ru`) translate directly from the chat bar.
   - **Dynamic Channel Context Menu** (`menu_children`) displays live `✓` state per channel and group DM.
