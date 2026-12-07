# Gemini Translate

Плагин перевода сообщений Discord через Google Gemini API с автоподбором доступных моделей, ротацией по квотам и переводом исходящих сообщений.

## Ветки репозитория

- `ios` — исходники плагина для **Unbound** (Discord iOS)
- `pc` — исходники userplugin для **Vencord** (Discord Desktop)
- `dist` — автогенерируемый билд плагина для установки в Unbound

## Установка в Unbound (iOS)

Вставь прямую ссылку на `manifest.json` из ветки `dist`:

```text
https://raw.githubusercontent.com/ayanamisuicide/23/dist/manifest.json
```

## Локальная сборка (iOS)

```bash
npm install
npm test
npm run typecheck
npm run build
```
