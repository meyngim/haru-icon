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
| artwork/ | The drawings: one SVG per icon in artwork/outline, plus catalog.json (category, tags, gesture, review status) and STYLE.md (the rules). Edit these. |
| icons/ | motion.json (all motion, edit it) and icons.json (approved icons, generated from artwork/). |
| scripts/ | `npm run icons:build` runs artwork.mjs (checks the drawings, writes icons/icons.json) and build.mjs (regenerates everything below). |
| packages/react | `@haruicon/react`: CSS-only motion, works in React Server Components. |
| packages/flutter | `haruicon` Dart package, no dependencies. |
| svg/ | Static SVG files of the approved icons. |
| video/ | Renderer for MOV ProRes 4444, WebM with alpha, GIF and PNG frames. Clips are written to video/out, which is not in git. |
| app/, resources/, routes/, database/ | The Laravel site. |

## Styles

Every icon comes in six styles from one name: `dot` (the default: lines with the accent signal dot), `outline`, `bold`, `filled`, `duotone` and `glass`. Only `dot` draws the dot; the other styles show the whole drawing, with loading as a pulse of the whole icon and success and error as the line colour (`--haru-success`, `--haru-error`).

```tsx
<BellIcon variant="duotone" />
<Haruicon name="bell" variant="glass" accent="#4c8dff" />
toSvg('bell', { variant: 'filled' })
```

Flutter: `HaruiconIcon(Haruicon.bell, variant: HaruiconVariant.filled)`. Static files are in `svg/` (dot) and `svg/<style>/`.

## Add or change an icon

1. Draw it on the 24 grid and save it as `artwork/outline/<name>.svg`: strokes only, plus one `<circle id="dot" r="1.5">`. `artwork/STYLE.md` has the rules and a template; the file opens as-is in Figma or Illustrator.
   If the dot stands for part of the object (a knob, a bullet, a node), also draw that part as `<path id="part" d="…"/>`: every style except `dot` shows it. If the dot is only a badge on a drawing that is whole without it, mark it `data-badge="true"`. The lint fails until one is there.
   If the outline is open (a bell, a pin, a user), add `<path id="area" d="…" fill="none" stroke="none"/>` with the closed shape to fill. The filled, duotone and glass styles use it; closed outlines need nothing extra.
2. Add it to `artwork/catalog.json` with `"status": "draft"`, a category, tags, a hint and a gesture.
3. `npm run icons:lint` checks every drawing against the style rules.
4. `npm run icons:build`, `php artisan db:seed --class=IconSeeder`, then open [/icons](http://127.0.0.1:8000/icons) and pick **Drafts** or **All** under **Review** in the sidebar (only when `APP_ENV=local`) to see the drafts next to the shipped icons, in every style and state.
5. To ship it: `node scripts/artwork.mjs --set <name> --status approved` (or `--status needs-work --note "…"` to keep it out), then `node scripts/build.mjs` and `php artisan db:seed --class=IconSeeder`.
6. Videos: `cd video && npm install && node render.mjs --icons name`

Motion is in `icons/motion.json`; each icon picks a gesture from it.

## Delete icons while reviewing

On [/icons](http://127.0.0.1:8000/icons), every icon has an **x** in its corner, in Shipped, Drafts and All (only when `APP_ENV=local`, in a browser on the same machine). It removes the drawing and its `catalog.json` entry at once. To undo, click the icon's empty place, press Ctrl+Z or Cmd+Z, or open **Deleted** under **Review**. Deleted icons wait in `storage/app/private/deleted-icons`, which is not in git, so they can still come back after a reload or a commit.

An icon with a dimmed x is used by the site itself, the docs or the Flutter tests (`IconTrash::IN_USE`) and stays.

When you are done, rebuild the packages and commit:

```
npm run icons:build
git add artwork/outline artwork/catalog.json database/data icons packages svg
git commit -m "Remove icons after review"
git push
```

## AI icon contest

[/contest](http://127.0.0.1:8000/contest) (only when `APP_ENV=local`) compares how different AI models draw the same 30 icons. Copy the prompt, give it to each model, and paste its whole reply under that model: every `<svg>` is read by its `data-name`, rebuilt from an allowlist of shapes, and checked by the artwork rules (notes only, they never block). Then judge with stars, a best pick per icon, and **Hide names** for a blind look.

Everything lives in `artwork/contest`: `PROMPT.md`, `contest.json` (the 30 icons and the entrants), `entries/<model>/<icon>.svg` and `scores.json`. None of it goes into the catalog, the site's icons or the packages.

## Planned: the haruicon CLI

`npx haruicon add <name>` will copy one icon's component into a project, with no package to install. The site already shows the command, marked "Soon", next to the React install and import lines. It will be built once the library has enough icons, and it is not published yet.

## License

Code: MIT. Artwork and exported files: CC0 1.0. The name and logo are not licensed.
