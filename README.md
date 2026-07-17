# Tasks — Premium To-Do Web Application

A clean, minimal task management app inspired by the built-in Android Tasks
experience (Google Tasks / Samsung Reminder), built with plain HTML, CSS,
and JavaScript — no frameworks, no build step, no dependencies.

## Description

Tasks is a single-page productivity app for organizing daily to-dos. It
combines a calming, modern visual style with a full feature set: categories,
priorities, due dates, search, filtering, sorting, and local persistence, so
nothing is lost on refresh.

## Features

- Add, edit, delete, and complete tasks with instant UI updates
- Task fields: title, description, category, priority, due date, due time, notes
- Six categories (Study, Work, Personal, Shopping, Health, Others) with colored badges
- Three priority levels (High, Medium, Low) with color indicators
- Live search across title, description, and notes
- Filter by status (All / Pending / Completed), category, and priority
- Sort by newest, oldest, due date, priority, or alphabetically
- Completed tasks collapse into a dedicated, collapsible section with strikethrough
- Home dashboard with greeting, live date/time, and stats (total, pending, completed, % complete)
- Dark mode / light mode toggle (respects system preference on first visit)
- Confirmation dialog before deleting a task
- Animated empty state, scroll-to-top button, smooth add/edit/delete/complete transitions
- Keyboard shortcuts: `N` to add a task, `/` to focus search, `Esc` to close dialogs
- Fully responsive from mobile to desktop, no horizontal scroll
- All data saved to `localStorage` — works completely offline

## Folder Structure

```
todo-app/
├── index.html          # App markup
├── css/
│   └── style.css        # All styling, theming, and responsive rules
├── js/
│   └── script.js         # App logic: state, storage, rendering, events
└── README.md
```

## Technologies Used

- HTML5 (semantic markup)
- CSS3 (custom properties, flexbox, grid, animations)
- Vanilla JavaScript (ES6+, no libraries)
- Google Fonts (Poppins)
- Browser `localStorage` for persistence

## How to Run

No installation or build step required.

1. Download or clone this folder.
2. Open `index.html` directly in any modern browser, **or**
3. Open the folder in VS Code and run it with the Live Server extension.

## Screenshots

_Add screenshots here after running the app locally, e.g._

- `screenshots/dashboard-light.png`
- `screenshots/dashboard-dark.png`
- `screenshots/add-task.png`

## Future Enhancements

- Drag-and-drop task reordering
- Recurring tasks and reminders/notifications
- Sub-tasks / checklists within a task
- Export/import tasks as JSON
- Cloud sync across devices

## Author

**Harshitha Kulkarni**
