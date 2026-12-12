# Haruicon

Animated state icons. Each icon shows what is happening (idle, active, loading, success, error), plays once and settles. One source builds every output: React and Next.js, Flutter, static SVG and video.

This folder is a Laravel 12 site (Inertia 2, React 19, TypeScript, Tailwind CSS 4, MySQL) with the icon library inside it.

## Run the site on a Mac

One-time setup with Homebrew:

```
brew install php composer mysql node
brew services start mysql
```

Then in this folder:

```
composer install
cp .env.example .env
php artisan key:generate
mysql -u root -e "CREATE DATABASE haruicon"
php artisan migrate --seed
npm install
npm run dev          # keep this running
php artisan serve    # in a second terminal, then open http://127.0.0.1:8000
```

Demo login: demo@example.com / password (early access plan). If your MySQL root user has a password, put it in DB_PASSWORD in `.env` first. More in SITE.md.

## Folders

| Folder | What it is |
|---|---|
| icons/ | The source: icons.json (artwork) and motion.json (all motion). Edit these. |
| scripts/build.mjs | `npm run icons:build` regenerates everything below from icons/. |
| packages/react | `@haruicon/react`: CSS-only motion, works in React Server Components. |
| packages/flutter | `haruicon` Dart package, no dependencies. |
| svg/ | 50 static SVG files. |
| video/ | Renderer for MOV ProRes 4444, WebM with alpha, GIF and PNG frames. video/out has 100 ready clips. |
| app/, resources/, routes/, database/ | The Laravel site. |

## Add or change an icon

1. Edit `icons/icons.json` (path on the 24 grid, dot position, gesture).
2. `npm run icons:build`
3. `php artisan db:seed --class=IconSeeder`
4. Videos: `cd video && npm install && node render.mjs --icons name`

Early access: `php artisan icons:early bell heart` locks icons to paid users, `--release` makes them free.

## License

Code: MIT. Artwork and exported files: CC0 1.0. The name and logo are not licensed.
