# Nawaya frontend

React and Vite frontend for the Nawaya public website.

## Local development

Install dependencies with `npm ci`, then start Vite with `npm run dev`. The default port is 3000.

To enable the chatbot, set `GEMINI_API_KEY` in `.env.local`. Vite embeds this value in the browser bundle, so use a key intended for browser use.

## Build

Run `npm run build` to generate `dist/`. Run `npm run preview` to serve the build locally.

## Backend environments

The frontend automatically selects its backend from the browser hostname at runtime.
No Vercel variables, project settings, or special staging build command are needed.

| Frontend hostname | Backend |
| --- | --- |
| `nawayaevent.com`, `www.nawayaevent.com` | `https://dashboard.nawayaevent.com` |
| All other hosts, including staging Vercel domains, previews and localhost | `https://staging.nawayaevent.com` |

Use the normal `npm run build` command for every deployment. The same `dist/`
works on both staging and production. `APP_ENV`, `VERCEL_ENV`,
`VERCEL_TARGET_ENV`, and `VITE_API_BASE_URL` do not control backend selection.
Production backend access requires an exact production hostname match; subdomains
and preview URLs use staging. If the production frontend gains another domain,
add its exact hostname to `utils/backend.ts`.

## Project layout

- `pages/` contains public routes and page-level flows.
- `components/` contains shared UI, dialogs, and styles.
- `context/` contains shared application state.
- `hooks/` and `utils/` contain reusable helpers.
- `public/` contains static assets and hosting files.
