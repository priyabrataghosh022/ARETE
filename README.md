# ARETE

**ARETE** is a dark blue, gym-themed React + TypeScript fitness tracker for logging strength training, running, and daily body weight — all stored locally with JSON backup/restore.

## Features

- **Two-Part Strength Logger:** Core 5 (`Deadlift`, `Back Squat`, `Bench Press`, `Front Squat`, `Power Clean`) + 11 athletic compound lifts and free-text accessory lifts with automatic per-set weight slot generation, Epley rep-to-weight scaling, live total volume, and `% of Bodyweight` ratios.
- **PRs & Goals:** Auto-pinned PR leaderboards, manual current PR entry, and progress bars for lift, body weight, and weekly run goals.
- **Running Command:** Tracks Easy, Tempo, Interval, and Long runs with live pace calculation, mileage breakdown charts, and full history.
- **Daily Motivation:** Rotating banner of verified quotes from Roman emperors, conquerors, and philosophers.
- **Master Workout Log & Backup:** Searchable, filterable day-by-day history with `kg/lb` & `km/mi` toggles and JSON export/import.

## Getting Started

```bash
npm install
npm run dev
```

## Tech Stack

- React 18 + TypeScript
- Vite 6
- Tailwind CSS v4
- Recharts
- Lucide React
