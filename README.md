# Gemini Translate (Vencord Userplugin)

Userplugin для **Vencord** (Discord Desktop), переводящий входящие и исходящие сообщения через Google Gemini API с автоподбором доступных моделей и ротацией по квотам.

## Ветки репозитория

- `pc` — исходники userplugin для **Vencord** (Discord Desktop)
- `ios` — исходники плагина для **Unbound** (Discord iOS)
- `dist` — автогенерируемый билд для установки в Unbound

## Установка в Vencord (PC)

Клонируй ветку `pc` в папку `src/userplugins/geminiTranslate` внутри локального репозитория Vencord:

```bash
git clone -b pc https://github.com/ayanamisuicide/23.git src/userplugins/geminiTranslate
pnpm build --dev
```
