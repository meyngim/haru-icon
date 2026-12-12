# Haruicon site

Laravel 12 + Inertia 2 + React 19 + Tailwind 4. Pages live in `resources/js/pages`. Icons render from the local package in `packages/react` (aliased as `@haruicon/react`), with path data from the `icons` table.

## Routes

| Route | What |
| --- | --- |
| `GET /` | Home, live state demo |
| `GET /icons` | Browse: search, group, state, size, accent |
| `GET /icons/{name}` | Detail: preview, React / Flutter / SVG code, download |
| `GET /pricing` | Free and early access plans |
| `GET /login`, `GET /register` (+ `POST`) | Guests only. Login is limited to 5 tries a minute |
| `POST /logout`, `GET /account` | Signed-in users only |
| `GET /up` | Health check |

## Gating

Icons with `is_early_access = true` are listed for everyone as locked cards. `App\Services\IconCatalog` leaves out their drawing (`d`, `dot`, `origin`) from the Inertia props unless the user's `plan` is `early`. Locked detail pages show an upgrade panel. There is no payment integration yet: set a user's plan by hand (`php artisan tinker`, `User::where('email', ...)->update(['plan' => 'early'])`).

## Early access command

```bash
php artisan icons:early rocket comet        # put icons in early access
php artisan icons:early rocket --release    # make them free, set released_at
```

`php artisan db:seed --class=IconSeeder` reloads `database/data/icons.json` by name and keeps each icon's early access flag. The seeded demo user is `demo@example.com` / `password` on the early plan.
