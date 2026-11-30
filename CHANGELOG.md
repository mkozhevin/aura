# CHANGELOG — AURA

## [3.0.11] — Dedicated Income Categories & Automatic Dot-Separated Money Inputs
### Added
- **Separate Income vs. Expense Categories (`getIncomeFinanceCategories` / `handleTxTypeChange`):** switching between **− Расход**, **+ Доход**, and **⇄ Перевод** when creating or editing a transaction now dynamically updates the category dropdown and comment placeholder. Income operations display dedicated income categories (**Зарплата**, **Подработка**, **Фриланс**, **Стипендия**, **Подарки**, **Кэшбэк и проценты**, **Продажи**, **Возврат**, **Другой доход**) instead of expense categories.
- **Automatic Dot Thousand-Separator Formatting (`formatMoneyInput`):** all money input fields across AURA (transaction amount, wallet balance, subscription amount, monthly budget limits, and goal target amounts) automatically group thousands with dots as you type (`1500` → `1.500`, `15000` → `15.000`, `500000` → `500.000`) while preserving cursor position and mobile numeric keypad ergonomics.
- **Service Worker Cache `v52`:** bumped `sw.js` cache version.

## [3.0.10] — Light Theme (Paper) Security Card Surface Fix
- Fixed Account Security card background in light theme (`Paper`).
