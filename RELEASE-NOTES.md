# CHANGELOG — AURA

## [3.1.2] — Subtask Inline Editing & Drag-and-Drop Reordering
### Added
- **Inline Subtask Editing (`updateSubtaskText`):** tap or click directly on any subtask inside the Task Card to edit its text in place; press `Enter` or tap outside to save, or press `Esc` to revert without losing scroll position.
- **Drag-and-Drop & One-Tap Subtask Reordering (`bindSubtaskDragAndDrop` / `moveSubtask` / `reorderSubtask`):**
  - Drag subtasks by the `⋮⋮` handle on both desktop (HTML5 drag-and-drop) and mobile (touch drag-and-drop protected against accidental sheet dismissal) with a clear drop-line indicator.
  - Added quick up/down chevron buttons (`↑` / `↓`) for effortless one-tap reordering when 2 or more subtasks exist.
- **Service Worker Cache `v55`:** bumped `sw.js` cache version.

## [3.1.1] — Evening Uncompleted Habits Reminder (21:00)
- Added daily 21:00 evening check for uncompleted habits with one-tap actions.
