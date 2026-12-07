<div align="center">

<img src="assets/banner.svg" alt="Gemini Translate — Discord Plugin for iOS (Unbound) and Desktop (Vencord)" width="100%" />

<br />
<br />

[![Version](https://img.shields.io/badge/version-v1.11.0-5865F2?style=for-the-badge&logo=sparkles&logoColor=white)](https://github.com/ayanamisuicide/23/blob/ios/manifest.json)
[![iOS Build](https://img.shields.io/github/actions/workflow/status/ayanamisuicide/23/build.yml?branch=ios&style=for-the-badge&logo=apple&logoColor=white&label=iOS%20Unbound)](https://github.com/ayanamisuicide/23/actions/workflows/build.yml)
[![PC CI](https://img.shields.io/github/actions/workflow/status/ayanamisuicide/23/ci-pc.yml?branch=pc&style=for-the-badge&logo=discord&logoColor=white&label=PC%20Vencord)](https://github.com/ayanamisuicide/23/actions/workflows/ci-pc.yml)
[![Gemini API](https://img.shields.io/badge/Google-Gemini%20API-8B5CF6?style=for-the-badge&logo=googlegemini&logoColor=white)](https://aistudio.google.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](index.tsx)

<br />

<p>
  <a href="#-установка"><b>Установка</b></a>
  &nbsp;·&nbsp;
  <a href="#-возможности"><b>Возможности</b></a>
  &nbsp;·&nbsp;
  <a href="#-команды-и-префиксы"><b>Команды и префиксы</b></a>
  &nbsp;·&nbsp;
  <a href="#-ротация-ключей-и-моделей"><b>Ротация и квоты</b></a>
  &nbsp;·&nbsp;
  <a href="#-ветки-репозитория"><b>Ветки</b></a>
  &nbsp;·&nbsp;
  <a href="#-разработка"><b>Разработка</b></a>
</p>

</div>

---

> **Gemini Translate** — кроссплатформенный плагин для **Discord iOS (Unbound)** и **Discord Desktop (Vencord)**. Переводит входящие и исходящие сообщения с учётом живого диалога, сленга и глоссария, автоматически балансирует квоты между несколькими API-ключами и моделями Gemini/Gemma.

## ⚡ Установка

<table>
<tr>
<td width="50%" valign="top">

### 📱 Discord iOS (Unbound)

1. Открой **Unbound → Plugins → +**
2. Вставь прямую ссылку на манифест из ветки `dist`:

```text
https://raw.githubusercontent.com/ayanamisuicide/23/dist/manifest.json
```

3. В настройках плагина укажи бесплатный ключ из [Google AI Studio](https://aistudio.google.com/apikey).

</td>
<td width="50%" valign="top">

### 💻 Discord Desktop (Vencord)

Клонируй ветку `pc` в папку `src/userplugins/geminiTranslate` внутри своего репозитория Vencord и пересобери:

```bash
git clone -b pc https://github.com/ayanamisuicide/23.git src/userplugins/geminiTranslate
pnpm build --dev
```

Включи **GeminiTranslate** в настройках плагинов Vencord и вставь API-ключ.

</td>
</tr>
</table>

> [!TIP]
> Плагин поддерживает **пул из нескольких API-ключей** (основной + резервные) и кастомный **API Base URL** (Cloudflare Worker / прокси), если Google AI Studio недоступен напрямую в твоём регионе.

---

## ✨ Возможности

<table>
<tr>
<td width="50%" valign="top">

### 💬 Входящий перевод и авто-чаты
- **Инлайн и шторка / карточка:** отображение под оригиналом или полная замена (на iOS — с мгновенной перерисовкой и открытием в шторке без лишнего API-запроса).
- **Автоперевод каналов:** новые сообщения, пачки истории при открытии, подгрузка при скролле вверх и разовый перевод последних сообщений без включения автоперевода.
- **Правки и удаления:** автоматический переперевод отредактированных сообщений (`MESSAGE_UPDATE`) и очистка при удалении (`MESSAGE_DELETE`).
- **Пересланные и Embed:** полная поддержка `messageSnapshots` / `message_snapshots` (включая вложенные embeds) и обычных Embed-карточек.

</td>
<td width="50%" valign="top">

### 🚀 Исходящий перевод
- **Автоперевод в выбранных чатах** или разовый перевод в любом чате через префиксы (`!en`, `!jp`, `!de`, `!tr`, пропуск — `!raw` / `! `).
- **Умный предпросмотр:** редактируемый текст, быстрый выбор языка и **тона** (`Обычный` / `Живой / сленг` / `Деловой` / `Краткий`).
- **Обратный перевод («Проверить смысл»):** одним нажатием переводит твой черновик обратно на родной язык.
- **Защита лимита Discord:** живой счётчик `2000` / `4000` (Nitro) и авто-открытие предпросмотра, если перевод длиннее лимита.
- **«Перевести и отредактировать»** для уже отправленных своих сообщений.

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🧠 Контекст, точность и защита токенов
- **Контекст диалога:** до 7 последних сообщений и цитируемый Reply с разделением ролей (`You` / собеседники).
- **Умный двусторонний режим:** если текст уже на твоём языке — переводит на второй язык (консервативная детекция RU, UK, EN, JA, ZH, KO, DE, ES, FR, TR, PL).
- **Глоссарий и пресеты стиля:** правила вида `Ayanami` (не переводить) и `buff = бафф`.
- **Защита разметки:** `@упоминания`, кастомные эмодзи, блоки кода, инлайн-код и URL (включая скобки вроде ссылок Wikipedia) не ломаются.

</td>
<td width="50%" valign="top">

### 🔑 Пул ключей, квоты и скорость
- **Мультиключевая ротация:** при 429 сначала перебирает все ключи на топовой модели, и только потом спускается ниже по цепочке.
- **Закрепление модели (`★`):** поставь любимую модель первой в очереди, сохранив остальные как автоматический фолбэк.
- **Персистентный LRU-кеш:** до 300 переводов (TTL 7 дней) сохраняются между перезапусками Discord.
- **Реальная отмена (`AbortSignal`):** закрытие шторки/модалки, кнопка «Стоп» в сканере или остановка пачки мгновенно отменяют запрос без кулдауна.

</td>
</tr>
</table>

---

## ⌨️ Команды и префиксы

### Префиксы в любом чате (iOS & PC)

| Префикс | Действие | Пример |
| :--- | :--- | :--- |
| `!en` `!ru` `!uk` `!de` `!es` `!fr` `!jp` `!ko` `!zh` `!tr` `!pl` | Разовый перевод сообщения на выбранный язык | `!en скоро буду` |
| `!tr` | Разовый перевод на язык исходящих по умолчанию | `!tr привет всем` |
| `!raw` или `! ` | Отправить сообщение **без перевода**, если в чате включён автоперевод | `!raw оставляем как есть` |

### Slash-команды (iOS / Unbound)

| Команда | Описание |
| :--- | :--- |
| `/tr <text> [lang]` | Быстрый перевод текста с предпросмотром или отправкой |
| `/gt out` | Включить / выключить перевод исходящих в текущем чате |
| `/gt auto` | Включить / выключить автоперевод входящих в текущем чате |
| `/gt history [count]` | Разово перевести последние `1–30` сообщений (без включения автоперевода) |
| `/gt confirm` | Переключить окно предпросмотра перед отправкой |
| `/gt lang <language>` | Сменить язык исходящих сообщений |
| `/gt status` | Показать активный пул ключей, закреплённую модель, дневную квоту и кеш |

> [!NOTE]
> На **PC (Vencord)** быстрое управление вынесено прямо в иконку перевода в строке ввода: **ЛКМ** — компактное меню чата (включая разовый перевод последних сообщений и кнопку остановки пачки), **ПКМ** или **Shift + ЛКМ** — мгновенный переключатель исходящего перевода.

---

## 🔄 Ротация ключей и моделей

```mermaid
flowchart LR
    A["Запрос перевода"] --> B{"Есть в LRU-кеше? (300 · 7д)"}
    B -- "Да" --> Z["Мгновенный ответ"]
    B -- "Нет" --> C["★ Закреплённая или Flash-latest"]
    C --> D["Пул ключей: Key 1 → Key 2 → Key N"]
    D -- "OK" --> E["Сохранить в кеш + ответ"]
    D -- "429 / 503" --> F["Фолбэк: Flash → Lite → Pro → Gemma"]
    F -- "OK" --> E
```

- **Быстрый режим (`fastMode`):** автоматически настраивает `thinkingBudget: 0` / `thinkingLevel: MINIMAL` для Gemini 2.5 / 3 и переключает модель при таймауте.
- **Сканер «Найти рабочие»:** проверяет доступные модели по всем ключам, запоминает `limit: 0` и отслеживает дневные лимиты до сброса `00:00 PT` (с быстрой ссылкой на квоты в AI Studio).

---

## 🌿 Ветки репозитория

| Ветка | Назначение | Платформа |
| :--- | :--- | :--- |
| [`ios`](https://github.com/ayanamisuicide/23/tree/ios) | Исходники плагина (основная ветка) | Discord iOS · **Unbound** |
| [`pc`](https://github.com/ayanamisuicide/23/tree/pc) | Исходники userplugin + юнит-тесты и CI | Discord Desktop · **Vencord** |
| [`dist`](https://github.com/ayanamisuicide/23/tree/dist) | Автоматическая сборка для установки в Unbound | GitHub Actions artifact |

---

## 🛠️ Разработка

<details>
<summary><b>Локальная сборка и тесты (iOS / Unbound)</b></summary>

```bash
npm ci
npm test           # 52 юнит-теста (Node test runner)
npm run typecheck  # TypeScript strict check
npm run build      # Rollup сборка в dist/index.js
```

</details>

<details>
<summary><b>Локальные тесты (PC / Vencord)</b></summary>

```bash
git checkout pc
node --experimental-strip-types --test tests/*.test.mjs
```

</details>

---

<div align="center">
<sub>Сделано <a href="https://github.com/ayanamisuicide">ayanami</a> · Google Gemini API · Unbound &amp; Vencord</sub>
</div>
