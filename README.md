# Планировщик поездки (МП11)

Приложение на React: пользователь выбирает страну, даты и сумму расходов в день, а на одной странице видит
маршрут по суше из Казахстана, погоду в столице по дням, праздники на даты поездки и бюджет в местной валюте и в тенге.
Поездки сохраняются в браузере, ими можно поделиться ссылкой.

- **Студент:** Мадариден Бекназар, группа 242p
- **Вариант:** 2 — Грузия (GEO)
- **Задача варианта:** чек-лист вещей по прогнозу (зонт при осадках ≥ 50 %, куртка при t° < 10) — `src/lib/packing.js`, тесты в `src/lib/packing.test.js`
- **Уровень:** базовый
- **Сайт:** https://trip-planner-mp11.vercel.app
- **Пример поездки:** https://trip-planner-mp11.vercel.app/trip?c=GEO&s=2027-04-29&e=2027-05-03&d=150

## Страницы

| Адрес | Что там |
|---|---|
| `/` | новая поездка: поиск страны, даты, сумма в день |
| `/trip?c=GEO&s=2027-05-01&e=2027-05-05&d=150` | страница поездки |
| `/trips` | сохранённые поездки (до 10) |
| любой другой | 404 |

## Источники данных

| Что | API | Кеш |
|---|---|---|
| Страны | world-countries@5.1.0 (jsDelivr) | 1 раз за сессию |
| Столица → координаты | Open-Meteo Geocoding | 24 ч |
| Прогноз | Open-Meteo Forecast | 30 мин |
| Праздники | Nager.Date | 24 ч |
| Курсы к тенге | fawazahmed0/currency-api | 24 ч |
| Флаг | flagcdn.com | браузер |

## Структура

```
src/lib/trip.js      контракт МП11 (чистые функции)
src/lib/borders.js   граф границ и BFS (МП7)
src/lib/weekend.js   оценка погоды dayScore (МП8)
src/lib/packing.js   задача варианта — чек-лист вещей
src/lib/fixtures/    сохранённые ответы API по Грузии
src/api/             по модулю на сервис + cache.js + loadTrip
src/pages/           страницы
src/state/           поездки: useReducer + localStorage
```

## Журнал данных (Грузия, GEO)

**(а) Валюта — `currencyOf`.** В наборе стран у Грузии одна валюта:

```json
"cca2": "GE", "currencies": { "GEL": { "name": "lari", "symbol": "₾" } }
```

Код `GEL` начинается с `cca2` = `GE`, поэтому `currencyOf` вернул `"GEL"`. Других валют нет, выбирать не из чего.

**(б) Геокодинг столицы.** Запрос `geocoding-api.open-meteo.com/v1/search?name=Tbilisi&count=10` вернул 6 результатов:

```
Tbilisi                       GE  PPLC   41.69143, 44.83412
Tbilisi Quarter               UA  PPLX
Tbilisi Marneuli              GE  AIRF
Tbilisi Soganlug              GE  AIRF
Tbilisi Waterfall             GE  FLLS
Tbilisi International Airport GE  AIRP
```

Есть одноимённое место в Украине (`UA`) и несколько аэродромов в Грузии. `pickCapital` выбрал первый результат
с `country_code = "GE"` и `feature_code = "PPLC"`: `{ name: "Tbilisi", lat: 41.69143, lon: 44.83412 }`.

**(в) Праздники в Nager.Date.** Для Грузии данные есть: `date.nager.at/api/v3/PublicHolidays/2027/GE` вернул 18 записей, например:

```json
{"date":"2027-01-01","localName":"ახალი წელი","name":"New Year's Day","countryCode":"GE"},
{"date":"2027-01-02","localName":"ახალი წელი","name":"New Year's Day","countryCode":"GE"},
{"date":"2027-05-02","name":"Easter Sunday", ...}
```

`localName` на грузинском, поэтому на странице выводится английское `name`. Пасха в 2027 году даёт
4 праздника подряд (30.04–03.05). Для стран без данных сервис отвечает не только 404: например, для `KP` пришёл
**204 без тела**. Оба случая обрабатываются одинаково — блок пишет «Для этой страны нет данных о праздниках в Nager.Date»,
остальная страница работает.

**(г) Курс в currency-api.** У лари курс есть (`kzt.json`, дата `2026-12-13`):

```json
{ "date": "2026-12-13", "kzt": { "gel": 0.0055060036, ... } }
```

1 ₸ = 0.0055 GEL, то есть 1 GEL ≈ 181.62 ₸. `toKzt(100, "GEL", rates)` = 100 ÷ 0.0055060036 = 18 162.0 ₸.

## Запуск

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # все тесты (vitest)
npm run build      # сборка для Vercel
```

Деплой: репозиторий подключается к Vercel; `vercel.json` перенаправляет все адреса на `index.html`, поэтому
обновление `/trip?...` по F5 не даёт 404.
