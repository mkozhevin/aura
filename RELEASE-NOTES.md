# CHANGELOG — AURA

## [3.2.0] — Daily Streak Flame System & Duolingo-Style Smart Reminders
### Added
- **Global Streak Flame System (`computeAuraStreakInfo` / `openStreakModal`):**
  - Header flame pill (`🔥 N` / `❄️ N`) reflecting live daily status (`Зажжён сегодня`, `Ждёт твоего шага`, `Горит дедлайн`, `Заморожен`).
  - Any daily productive action (habit check-in, completed task, focus session, financial entry, or daily mood check-in) lights today's flame with a celebration chime, particles, and milestone banners (`3`, `7`, `14`, `30`, `60`, `100` days).
  - **5 Flame Tiers:** Искра (`0–2`), Пламя (`3–6`), Костёр (`7–13`), Солнечный ритм (`14–29`), Сверхновая (`30+`).
  - **Streak Freeze (`❄️ 2/2`):** up to 2 freezes in stock (+1 earned every 7 active days), automatic rescue for a missed yesterday, and manual one-tap activation for rest days — synced across devices via `streakMeta`.
- **Duolingo-Style Escalating Reminders (`buildDuolingoCopy`):**
  - **3 Personality Tones:** `Спокойный`, `Бодрый`, and `Дерзкий 🔥`.
  - **4 Daily Triggers:** Утренний старт (`09:30`), Дневной импульс (`15:00` if flame still unlit), Вечерняя проверка привычек (`21:00`), and Спасение огонька (`22:45` urgent alert with one-tap **Зажечь сейчас** / **Заморозить ❄️**).
- **Service Worker Cache `v56`:** bumped `sw.js` cache version.
