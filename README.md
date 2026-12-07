<div align="center">

<img src="assets/banner.svg" alt="Gemini Translate — Discord Plugin for iOS (Unbound) and Desktop (Vencord)" width="100%" />

<br />
<br />

<a href="https://github.com/ayanamisuicide/23/blob/ios/manifest.json"><img src="assets/badges/version.svg" height="30" alt="v1.11.0" /></a>&nbsp;
<a href="https://github.com/ayanamisuicide/23/actions/workflows/build.yml"><img src="assets/badges/ios.svg" height="30" alt="iOS Unbound" /></a>&nbsp;
<a href="https://github.com/ayanamisuicide/23/actions/workflows/ci-pc.yml"><img src="assets/badges/pc.svg" height="30" alt="PC Vencord" /></a>&nbsp;
<a href="https://aistudio.google.com/"><img src="assets/badges/gemini.svg" height="30" alt="Gemini API" /></a>&nbsp;
<a href="index.tsx"><img src="assets/badges/typescript.svg" height="30" alt="TypeScript 5" /></a>

<br />

<p>
  <a href="#-установка"><b>Установка</b></a>
  &nbsp;·&nbsp;
  <a href="#-возможности"><b>Возможности</b></a>
  &nbsp;·&nbsp;
  <a href="#-команды-и-префиксы"><b>Команды</b></a>
  &nbsp;·&nbsp;
  <a href="#-ротация-ключей-и-моделей"><b>Ротация AI</b></a>
  &nbsp;·&nbsp;
  <a href="#-ветки-и-разработка"><b>Ветки</b></a>
</p>

</div>

<p align="center">
  <img src="assets/divider.svg" width="100%" alt="" />
</p>

> **Gemini Translate** — кроссплатформенный AI-переводчик для **Discord iOS (Unbound)** и **Discord Desktop (Vencord)**. Понимает контекст живого диалога, сленг и глоссарий, умеет переводить входящие и исходящие сообщения и сам балансирует квоты между пулом API-ключей и моделями Gemini / Gemma.

---

## ⚡ Установка

Выбери свою платформу — нажми на карточку ниже, чтобы раскрыть варианты установки:

<details>
<summary><img src="assets/install-ios.svg" width="460" valign="middle" alt="Discord iOS — Unbound" /></summary>

<br />

#### Вариант 1 · Быстрая установка по ссылке (рекомендуется)

1. Открой **Discord → Настройки → Unbound → Plugins → `+`**
2. Вставь прямую ссылку на автообновляемый манифест из ветки `dist`:

```text
https://raw.githubusercontent.com/ayanamisuicide/23/dist/manifest.json
```

3. Перезапусти клиент (если потребуется), зайди в настройки **Gemini Translate** и вставь бесплатный ключ из [Google AI Studio](https://aistudio.google.com/apikey).

#### Вариант 2 · Сборка из исходников (для разработчиков)

```bash
git clone -b ios https://github.com/ayanamisuicide/23.git
cd 23
npm ci
npm run build
```

Готовый бандл и манифест появятся в папке `dist/`.

</details>

<br />

<details>
<summary><img src="assets/install-pc.svg" width="460" valign="middle" alt="Discord PC — Vencord" /></summary>

<br />

#### Вариант 1 · Установка в локальный Vencord (userplugin)

Клонируй ветку `pc` в папку `src/userplugins/geminiTranslate` внутри своего репозитория Vencord и пересобери:

```bash
git clone -b pc https://github.com/ayanamisuicide/23.git src/userplugins/geminiTranslate
pnpm build --dev
```

После сборки включи **GeminiTranslate** в настройках плагинов Vencord и укажи API-ключ.

#### Вариант 2 · Быстрое обновление уже установленного плагина

```bash
git -C src/userplugins/geminiTranslate pull
pnpm build --dev
```

#### Управление в чате на PC

- **ЛКМ** по иконке перевода в строке ввода — компактное меню чата (исходящие, автоперевод, предпросмотр, разовый перевод последних сообщений и остановка пачки).
- **ПКМ** или **Shift + ЛКМ** — мгновенно включить/выключить перевод исходящих в текущем чате.

</details>

<br />

> [!TIP]
> Можно добавить **несколько API-ключей** (основной + резервные) и указать кастомный **API Base URL** (Cloudflare Worker / прокси), если Google AI Studio недоступен напрямую в твоём регионе.

<p align="center">
  <img src="assets/divider.svg" width="100%" alt="" />
</p>

## ✨ Возможности

### 💬 Входящий перевод и авто-чаты
- **Инлайн, карточка и шторка:** перевод под оригиналом или полная замена текста; на iOS — мгновенное открытие уже переведённого сообщения в шторке и перерисовка стиля без повторного API-запроса.
- **Автоперевод каналов:** новые сообщения, история при открытии, подгрузка при прокрутке вверх и разовый перевод последних сообщений без включения автоперевода.
- **Правки и удаления:** автоматический переперевод отредактированных сообщений (`MESSAGE_UPDATE`) и очистка при удалении (`MESSAGE_DELETE`).
- **Пересланные и Embed:** полная поддержка `messageSnapshots` / `message_snapshots` (включая вложенные embeds) и обычных Embed-карточек.

### 🚀 Исходящий перевод
- **Автоперевод в выбранных чатах** или разовый перевод в любом чате через префиксы (`!en`, `!jp`, `!de`, `!tr`, пропуск — `!raw` / `! `).
- **Умный предпросмотр:** редактируемый текст, быстрый выбор языка и **тона** (`Обычный` · `Живой / сленг` · `Деловой` · `Краткий`).
- **Обратный перевод («Проверить смысл»):** в один клик переводит черновик обратно на родной язык для проверки смысла перед отправкой.
- **Защита лимита Discord:** живой счётчик `2000` / `4000` (Nitro) и авто-переход в предпросмотр, если перевод длиннее лимита.
- **«Перевести и отредактировать»** для уже отправленных своих сообщений.

### 🧠 Контекст, точность и защита разметки
- **Контекст диалога:** до 7 последних сообщений и цитируемый Reply с разделением ролей (`You` / собеседники).
- **Умный двусторонний перевод:** если сообщение уже на твоём основном языке — переводит на второй язык (консервативное определение RU, UK, EN, JA, ZH, KO, DE, ES, FR, TR, PL).
- **Глоссарий и стиль:** правила вида `Ayanami` (не переводить) и `buff = бафф`, плюс пресеты стиля и кастомный промпт.
- **Защита токенов:** `@упоминания`, кастомные эмодзи, блоки кода, инлайн-код и URL (включая скобки вроде ссылок Wikipedia) сохраняются нетронутыми.

### 🔑 Пул ключей, квоты и скорость
- **Мультиключевая ротация:** при `429` сначала перебирает все ключи на топовой модели, и только затем спускается ниже по цепочке.
- **Закрепление модели (`★`):** можно поставить любимую модель первой, сохранив остальные как автоматический фолбэк.
- **Персистентный LRU-кеш:** до 300 переводов (TTL 7 дней) сохраняются между перезапусками Discord.
- **Реальная отмена (`AbortSignal`):** закрытие окна, кнопка «Стоп» в сканере или остановка пачки мгновенно отменяют запрос и не вешают кулдаун на рабочие модели.

<p align="center">
  <img src="assets/divider.svg" width="100%" alt="" />
</p>

## ⌨️ Команды и префиксы

<details open>
<summary><b>Префиксы сообщений (iOS &amp; PC)</b></summary>

<br />

| Префикс | Действие | Пример |
| :--- | :--- | :--- |
| `!en` `!ru` `!uk` `!de` `!es` `!fr` `!jp` `!ko` `!zh` `!tr` `!pl` | Разовый перевод сообщения на выбранный язык | `!en скоро буду` |
| `!tr` | Разовый перевод на язык исходящих по умолчанию | `!tr привет всем` |
| `!raw` или `! ` | Отправить **без перевода**, если в чате включён автоперевод | `!raw как есть` |

</details>

<br />

<details>
<summary><b>Slash-команды (iOS / Unbound)</b></summary>

<br />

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

<p align="center">
  <img src="assets/divider.svg" width="100%" alt="" />
</p>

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

- **Быстрый режим (`fastMode`):** автоматически подбирает `thinkingBudget: 0` / `thinkingLevel: MINIMAL` для Gemini 2.5 / 3 и переключает модель при таймауте.
- **Сканер «Найти рабочие»:** проверяет доступные модели по всем ключам, запоминает `limit: 0` и считает дневные лимиты до сброса `00:00 PT`.

<p align="center">
  <img src="assets/divider.svg" width="100%" alt="" />
</p>

## 🌿 Ветки и разработка

| Ветка | Назначение | Платформа |
| :--- | :--- | :--- |
| [`ios`](https://github.com/ayanamisuicide/23/tree/ios) | Исходники плагина (основная ветка) | Discord iOS · **Unbound** |
| [`pc`](https://github.com/ayanamisuicide/23/tree/pc) | Исходники userplugin + юнит-тесты и CI | Discord Desktop · **Vencord** |
| [`dist`](https://github.com/ayanamisuicide/23/tree/dist) | Автоматическая сборка для установки в Unbound | GitHub Actions artifact |

<details>
<summary><b>Команды сборки и тестирования</b></summary>

<br />

**iOS (Unbound):**
```bash
npm ci
npm test           # 52 юнит-теста (Node test runner)
npm run typecheck  # TypeScript strict check
npm run build      # Rollup сборка в dist/index.js
```

**PC (Vencord):**
```bash
git checkout pc
node --experimental-strip-types --test tests/*.test.mjs
```

</details>

---

<div align="center">
<sub>Сделано <a href="https://github.com/ayanamisuicide">ayanami</a> · Google Gemini API · Unbound &amp; Vencord</sub>
</div>
