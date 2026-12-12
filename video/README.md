# Haruicon video

Renders every Haruicon icon's state motion to video clips with a transparent background, for editors, slides and the web.
Frames are drawn with [resvg](https://github.com/yisibl/resvg-js) from `icons/icons.json` and `icons/motion.json` (the same motion source as `haruicon.css`), then encoded with ffmpeg. No browser needed.

## Install

Needs Node 22 and `ffmpeg` on the PATH (with libvpx-vp9 and prores_ks).

```sh
cd video && npm install
```

## Commands

```sh
node render.mjs                                   # all icons, active + success, webm + gif
node render.mjs --icons check,bell --states all   # one or more icons, every state
node render.mjs --formats mov,png --size 1080     # for video editors
node render.mjs --color '#ffffff' --accent '#4c8dff' --bg transparent
```

| Option | Default | |
| --- | --- | --- |
| `--icons` | `all` | comma list of icon names |
| `--states` | `active,success` | `active`, `success`, `loading`, `error` or `all` |
| `--formats` | `webm,gif` | `webm`, `gif`, `mov`, `png` |
| `--size` / `--fps` | `512` / `60` | for webm, mov and png |
| `--gif-size` / `--gif-fps` | `128` / `30` | for gif |
| `--color` / `--accent` | `#111111` / `#e4572e` | line and dot colour |
| `--bg` | `transparent` | or a colour such as `#ffffff` |
| `--pad` | `1` | margin around the 24 grid in grid units, so swings and spins are not cut off |
| `--crf` | `30` | VP9 quality (higher is smaller) |
| `--out` | `video/out` | output folder |

Output: `out/<format>/<icon>-<state>.<ext>`; a PNG sequence is a folder, `out/png/<icon>-<state>/0001.png`.

Clips: 150 ms rest, the state's motion, 250 ms rest, so the first and last frames match. `loading` is a seamless loop with no rest
(1600 ms; 1800 ms for spinning icons, where the dot pulse restarts at the loop point).

## Which format

| Editor | Use |
| --- | --- |
| Premiere Pro, Final Cut Pro, DaVinci Resolve | MOV (ProRes 4444, with alpha) |
| After Effects | MOV or PNG sequence |
| Web, CapCut, Canva | WebM (VP9 with alpha) or GIF |
