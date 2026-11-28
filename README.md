# Nawaya frontend

React and Vite frontend for the Nawaya public website.

## Local development

Install dependencies with `npm ci`, then start Vite with `npm run dev`. The default port is 3000.

To enable the chatbot, set `GEMINI_API_KEY` in `.env.local`. Vite embeds this value in the browser bundle, so use a key intended for browser use.

## Build

Run `npm run build` to generate `dist/`. Run `npm run preview` to serve the build locally.

## Project layout

- `pages/` contains public routes and page-level flows.
- `components/` contains shared UI, dialogs, and styles.
- `context/` contains shared application state.
- `hooks/` and `utils/` contain reusable helpers.
- `public/` contains static assets and hosting files.
