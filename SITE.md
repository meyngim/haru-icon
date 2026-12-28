# Haruicon site

Laravel 13 + Inertia 3 + React 19 + Tailwind 4. Pages live in `resources/js/pages`. Icons render from the local package in `packages/react` (aliased as `@haruicon/react`), with path data from the `icons` table.

Right now the site is the core product: browse and preview every icon. There are no accounts and no payments yet, and every icon is free.  The pricing page was removed while the project goes open source; `git log -- resources/js/pages/Pricing.tsx` finds it to restore.

## Routes

| Route | What |
| --- | --- |
| `GET /` | Home: a live wall of every icon that plays each state, how it works, install |
| `GET /icons` | Browse: search, group, state, size, stroke, accent |
| `GET /icons/{name}` | Detail: large preview, every state, colour/stroke/size, React / Flutter / SVG code, SVG and PNG download, related icons |
| `DELETE /icons/{name}`, `POST /icons/{name}/restore` | Delete an icon while reviewing, and undo it. **Own machine only** (404 unless `APP_ENV=local` and the browser is on the same machine) |
| `GET /up` | Health check |
| `GET /contest` | AI icon contest, **local only** (404 unless `APP_ENV=local`): the prompt with a Copy button, each model's 30 drawings by model or by icon, paste box per model, stars, best pick, hide names. Files in `artwork/contest`, never in the library |

## Shareable links

Browse and detail settings live in the query string, so a link opens the same view:

- `/icons?style=duotone&icon=bell&q=bell&group=Feedback&state=loading&size=48&stroke=2&accent=4c8dff`
- `/icons/bell?style=glass&state=success&color=111111&accent=4c8dff&stroke=2&size=48`

On /icons, `icon` is the picked icon: clicking a tile opens a bar at the bottom with Copy import, Copy SVG, Download and More (the full panel with states and React, Flutter and SVG code). Escape closes the panel, then the bar; `/` jumps to search. Style, category, state, stroke and accent are in the sidebar (a menu button on phones); search and size are in the top bar. /icons uses the full window width. On wide screens the sidebar folds into a narrow rail with one button per section (hover for its name; clicking reopens the sidebar there); the open or closed choice is kept in localStorage `haruicon.sidebar`. Colours are 6-digit hex without `#`. Values at their default are left out. `style` is one of dot (the default), outline, bold, filled, duotone or glass; the last style picked is also remembered in the browser (localStorage `haruicon.style`) and carried on links between pages, and the copy-code snippets and downloads use it. On a detail page, the left and right arrow keys move to the neighbouring icons.

## Data

`php artisan db:seed --class=IconSeeder` reloads `database/data/icons.json` by name and removes icons that are no longer in it. The `users.plan`, `icons.is_early_access` and `icons.released_at` columns are still in the schema in case plans return, but nothing reads them now.
