# Gemini Translate — Design System (`DESIGN.md`)

Craft guidelines distilled from [Deft](https://usedeft.dev/) (`anti-slop-review`, `improve-ui`, `apple-design`, `fix-layout-shift`) and adapted to the native constraints of **Discord Phoenix / Sunbird (`wit/ui.wit`)**.

## Core Principles

1. **Action-First Hierarchy (No Scroll Tax on Mobile)**
   - The primary controls for the current channel (Incoming → RU, Outgoing → EN, Translate Chat) must appear at the very top of the panel, immediately reachable without scrolling on iPhone.
   - Secondary controls (Model picker, Diagnostics, Update check) sit cleanly below in descending order of frequency.
2. **Zero AI Slop**
   - No decorative sparkles (`✦`), bullet prefixes (`●`), or marketing fluff in labels, buttons, or toasts.
   - Rely on native typography (`Heading`, `Label`, `Body`, `Muted`), color semantics, and Discord Mana icons for visual hierarchy.
   - Keep button labels to 1–2 crisp words (`Модели`, `Тест`, `Сброс`, `Очистить`) so 2-column grids never wrap or clip on narrow phone screens.
3. **Zero Layout Shift**
   - Avoid uncached remote hero images above interactive controls on mobile pages; loading delays shift controls under the user's thumb.
   - Keep button heights and column counts fixed across idle/busy states (change label + `disabled: true` in place, never insert/remove sibling rows mid-tap).
4. **Semantic Color Tokens**
   - `OK` (`0x23A55A`) — ready state, successful operations.
   - `ACTIVE` (`0x5865F2` / `0x8B9BFF`) — live translation or history job in progress.
   - `WARN` (`0xF0B232`) — missing API key or recoverable warning.
   - `ERROR` (`0xF23F43`) — failed API call or destructive action.
5. **Native Platform Primitives Only**
   - Mobile (`iOS` / `Android`): `ui::open_page`, `Node::create_checkbox`, `Node::create_select`, `Scroll { columns: 2 }`, verified `Icon::Mana(...)` + Retina `Icon::Url(...)`. Never use `Icon::Svg` (unsupported on phones).
   - Desktop: native `UserPanel` with `PanelProgress` + Stop button while jobs are active, hidden when idle (`panel.update(None)`).
