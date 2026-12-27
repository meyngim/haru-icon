// Runs the artwork checker on contest entries, which live outside the library.
// Reads {"<icon>": "<svg>", ...} on stdin and prints {"<icon>": {"errors": [...], "warnings": [...]}}.
// The notes are only shown on the contest page; they never block an entry.
import { checkIcon, readArtwork } from './artwork.mjs';

const CATEGORY = 'Contest';
// Stand-in catalog data, so only the drawing itself is checked.
const META = { category: CATEGORY, status: 'draft', gesture: 'pop', tags: ['contest', 'entry'] };

let input = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) input += chunk;

// The contest is outline only: no signal dot and no Bold style, so notes about those don't apply.
const applies = (note) => !/^No signal dot/.test(note) && !/\bBold\b/.test(note);

const out = {};
for (const [name, svg] of Object.entries(JSON.parse(input || '{}'))) {
  try {
    const { errors, warnings } = checkIcon(name, META, readArtwork(String(svg)), [CATEGORY]);
    out[name] = { errors: errors.filter(applies), warnings: warnings.filter(applies) };
  } catch (e) {
    out[name] = { errors: [e instanceof Error ? e.message : String(e)], warnings: [] };
  }
}
process.stdout.write(JSON.stringify(out));
