<div align="center">

<img src="assets/hero.svg" alt="Gemini Translate — AI Translator for Discord iOS (Unbound) and Desktop (Vencord)" width="100%" />

<br />
<br />

<a href="https://github.com/ayanamisuicide/23/blob/ios/manifest.json"><img src="assets/badges/version.svg" height="30" alt="v1.11.0" /></a>&nbsp;&nbsp;<a href="https://github.com/ayanamisuicide/23/actions/workflows/build.yml"><img src="assets/badges/ios.svg" height="30" alt="iOS Unbound" /></a>&nbsp;&nbsp;<a href="https://github.com/ayanamisuicide/23/actions/workflows/ci-pc.yml"><img src="assets/badges/pc.svg" height="30" alt="PC Vencord" /></a>&nbsp;&nbsp;<a href="https://aistudio.google.com/"><img src="assets/badges/gemini.svg" height="30" alt="Gemini API" /></a>&nbsp;&nbsp;<a href="index.tsx"><img src="assets/badges/typescript.svg" height="30" alt="TypeScript 5" /></a>

</div>

<br />

<details>
<summary><img src="assets/install-ios.svg" width="96%" valign="middle" alt="Discord iOS — Unbound" /></summary>

<br />

**Вариант 1 · Быстрая установка по ссылке (рекомендуется)**

1. Открой **Discord → Настройки → Unbound → Plugins → `+`**
2. Вставь прямую ссылку на автообновляемый манифест из ветки `dist`:

```text
https://raw.githubusercontent.com/ayanamisuicide/23/dist/manifest.json
```

3. В настройках **Gemini Translate** укажи бесплатный API-ключ из [Google AI Studio](https://aistudio.google.com/apikey) *(можно сразу добавить несколько резервных ключей и кастомный API Base URL / прокси)*.

---

**Вариант 2 · Локальная сборка из исходников**

```bash
git clone -b ios https://github.com/ayanamisuicide/23.git
cd 23
npm ci
npm run build
```

</details>

<br />

<details>
<summary><img src="assets/install-pc.svg" width="96%" valign="middle" alt="Discord PC — Vencord" /></summary>

<br />

**Вариант 1 · Установка userplugin в Vencord**

Клонируй ветку `pc` в `src/userplugins/geminiTranslate` внутри своего репозитория Vencord и пересобери клиент:

```bash
git clone -b pc https://github.com/ayanamisuicide/23.git src/userplugins/geminiTranslate
pnpm build --dev
```

После сборки включи **GeminiTranslate** в настройках Vencord и вставь API-ключ из [Google AI Studio](https://aistudio.google.com/apikey).

---

**Вариант 2 · Обновление уже установленного плагина**

```bash
git -C src/userplugins/geminiTranslate pull
pnpm build --dev
```

---

**Быстрое управление в строке ввода**
- **ЛКМ** по иконке перевода — компактное меню чата (исходящие, автоперевод, предпросмотр, разовый перевод последних сообщений и кнопка остановки пачки).
- **ПКМ** или **Shift + ЛКМ** — мгновенно переключить перевод исходящих для текущего чата.

</details>

<br />

<div align="center">
  <img src="assets/bento.svg" alt="Gemini Translate — Multi-Key Pool, Dialogue Context, Auto-Chats, Persistent Cache, Token Guard" width="100%" />
</div>

<br />

<details>
<summary><img src="assets/acc-commands.svg" width="96%" valign="middle" alt="Префиксы сообщений и Slash-команды" /></summary>

<br />

**Префиксы в любом чате (iOS & PC)**

| Префикс | Действие | Пример |
| :--- | :--- | :--- |
| `!en` `!ru` `!uk` `!de` `!es` `!fr` `!jp` `!ko` `!zh` `!tr` `!pl` | Разовый перевод сообщения на выбранный язык | `!en скоро буду` |
| `!tr` | Разовый перевод на язык исходящих по умолчанию | `!tr привет всем` |
| `!raw` или `! ` | Отправить без перевода при включённом автопереводе | `!raw оставляем как есть` |

**Slash-команды (iOS / Unbound)**

| Команда | Описание |
| :--- | :--- |
| `/tr <text> [lang]` | Быстрый перевод текста с предпросмотром или отправкой |
| `/gt out` | Включить / выключить перевод исходящих в текущем чате |
| `/gt auto` | Включить / выключить автоперевод входящих в текущем чате |
| `/gt history [count]` | Разово перевести последние `1–30` сообщений без включения автоперевода |
| `/gt confirm` | Переключить окно предпросмотра перед отправкой |
| `/gt lang <language>` | Сменить язык исходящих сообщений |
| `/gt status` | Показать пул ключей, закреплённую модель, дневную квоту и кеш |

</details>

<br />

<details>
<summary><img src="assets/acc-dev.svg" width="96%" valign="middle" alt="Ветки репозитория, тесты и локальная сборка" /></summary>

<br />

| Ветка | Назначение | Платформа |
| :--- | :--- | :--- |
| [`ios`](https://github.com/ayanamisuicide/23/tree/ios) | Исходники плагина (основная ветка) | Discord iOS · Unbound |
| [`pc`](https://github.com/ayanamisuicide/23/tree/pc) | Исходники userplugin + юнит-тесты и CI | Discord Desktop · Vencord |
| [`dist`](https://github.com/ayanamisuicide/23/tree/dist) | Автоматическая сборка для установки в Unbound | GitHub Actions artifact |

**iOS (Unbound):**
```bash
npm ci
npm test              # юнит-тесты (включая проверку версии в SVG/README)
npm run typecheck     # TypeScript strict check
npm run sync:version  # синхронизировать версию из manifest.json в SVG и README
npm run build         # Rollup сборка в dist/index.js
```

**PC (Vencord):**
```bash
git checkout pc
node --experimental-strip-types --test tests/*.test.mjs
```

</details>

<br />

<div align="center">
  <sub><a href="https://github.com/ayanamisuicide">ayanami</a> · Google Gemini API · Unbound &amp; Vencord</sub>
</div>
