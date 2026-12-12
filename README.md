# Haruicon

Animated state icons. Each icon shows what is happening (idle, active, loading, success, error), plays once and settles. One source builds every output: React and Next.js, Flutter, static SVG and video.

This folder is a Laravel 13 site (Inertia 3, React 19, TypeScript, Tailwind CSS 4, MySQL) with the icon library inside it. It needs PHP 8.3 or newer and Node 22.

## Run the site on a Mac

One-time setup with Homebrew:

```
brew install php composer mysql node
brew services start mysql
```

Herd or Herd Lite also works for PHP and Composer. Check `php -v` shows 8.3 or newer.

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

If your MySQL root user has a password, put it in DB_PASSWORD in `.env` first. More in SITE.md.

After `git pull`, run `composer install` and `npm install && npm run build` again. Composer also clears compiled views, so pages never use a template from an older version (a blank page in the browser is the sign of a stale one; `php artisan view:clear` fixes it by hand).

If an `artisan` command fails with no message, your PHP may have `display_errors` off (Herd Lite ships that way). `artisan` now prints startup errors anyway; for any other PHP script, run it as `php -d display_errors=stderr ...` to see the error.

## Folders

| Folder | What it is |
|---|---|
| icons/ | The source: icons.json (artwork) and motion.json (all motion). Edit these. |
| scripts/build.mjs | `npm run icons:build` regenerates everything below from icons/. |
| packages/react | `@haruicon/react`: CSS-only motion, works in React Server Components. |
| packages/flutter | `haruicon` Dart package, no dependencies. |
| svg/ | 50 static SVG files. |
| video/ | Renderer for MOV ProRes 4444, WebM with alpha, GIF and PNG frames. Clips are written to video/out, which is not in git. |
| app/, resources/, routes/, database/ | The Laravel site. |

## Add or change an icon

1. Edit `icons/icons.json` (path on the 24 grid, dot position, gesture).
2. `npm run icons:build`
3. `php artisan db:seed --class=IconSeeder`
4. Videos: `cd video && npm install && node render.mjs --icons name`

## License

Code: MIT. Artwork and exported files: CC0 1.0. The name and logo are not licensed.
