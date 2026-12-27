<?php

namespace App\Services\Contest;

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * The AI icon contest: several models draw the same 30 icons from one prompt, and Ti judges them.
 *
 * Kept apart from the icon library in plain files under artwork/contest:
 *   PROMPT.md                     the brief every model gets
 *   contest.json                  the 30 icons in order with their group, and the entrants
 *   entries/<entrant>/<icon>.svg  each model's drawings, rebuilt clean by ContestSvg
 *   entries/<entrant>/checks.json the artwork checker's notes on each drawing
 *   scores.json                   stars per icon, and the best pick per icon
 */
class Contest
{
    private readonly string $dir;

    public function __construct(?string $dir = null)
    {
        $this->dir = rtrim($dir ?? base_path('artwork/contest'), '/');
    }

    /** Everything the contest page shows. */
    public function data(): array
    {
        $config = $this->config();
        $scores = $this->scores();

        $entrants = array_map(function (array $e) use ($config) {
            $checks = $this->readJson($this->entrantDir($e['slug']).'/checks.json', []);
            $entries = [];
            foreach ($config['icons'] as $icon) {
                $file = $this->entryFile($e['slug'], $icon['name']);
                if (! is_file($file)) {
                    continue;
                }
                $clean = ContestSvg::clean((string) file_get_contents($file));
                if (! is_array($clean)) {
                    continue;
                }
                $check = $checks[$icon['name']] ?? ['errors' => [], 'warnings' => []];
                $entries[$icon['name']] = [
                    'shapes' => $clean['shapes'],
                    'notes' => array_values([...($check['errors'] ?? []), ...($check['warnings'] ?? [])]),
                ];
            }

            return ['slug' => $e['slug'], 'name' => $e['name'], 'entries' => (object) $entries];
        }, $config['entrants']);

        return [
            'prompt' => $this->prompt(),
            'seed' => $config['seed'],
            'icons' => $config['icons'],
            'entrants' => $entrants,
            'scores' => [
                'stars' => (object) array_map(fn ($s) => (object) $s, $scores['stars']),
                'best' => (object) $scores['best'],
            ],
        ];
    }

    public function prompt(): string
    {
        return (string) file_get_contents($this->dir.'/PROMPT.md');
    }

    /** @return list<string> the 30 icon names, in order */
    public function iconNames(): array
    {
        return array_column($this->config()['icons'], 'name');
    }

    public function hasEntrant(string $slug): bool
    {
        return in_array($slug, array_column($this->config()['entrants'], 'slug'), true);
    }

    public function hasIcon(string $name): bool
    {
        return in_array($name, $this->iconNames(), true);
    }

    // ---------- Answers ----------

    /**
     * Reads every <svg> in a pasted answer and saves the drawings for one entrant.
     *
     * When some icons are already in and $replace is false, nothing is saved and `confirm` lists them.
     *
     * @return array{entrant: string, saved: list<string>, replaced: list<string>, unknown: list<string>, invalid: list<array{name: string, reason: string}>, missing: list<string>, repeated: list<string>, confirm: list<string>, found: int}
     */
    public function addAnswer(string $slug, string $text, bool $replace): array
    {
        $names = $this->iconNames();
        $result = ['entrant' => $slug, 'saved' => [], 'replaced' => [], 'unknown' => [], 'invalid' => [], 'missing' => [], 'repeated' => [], 'confirm' => [], 'found' => 0];

        /** @var array<string, array{shapes: list<array{tag: string, attrs: array<string, string>}>}> $good */
        $good = [];
        foreach (self::splitAnswer($text) as $block) {
            $result['found']++;
            $name = $block['name'];
            if ($name === null || ! in_array($name, $names, true)) {
                $result['unknown'][] = $name ?? 'an SVG with no name';

                continue;
            }
            $clean = ContestSvg::clean($block['svg']);
            if (is_string($clean)) {
                $result['invalid'][] = ['name' => $name, 'reason' => $clean];

                continue;
            }
            if (isset($good[$name])) {
                // The same icon twice in one paste: the later one wins.
                $result['repeated'][] = $name;
            }
            $good[$name] = $clean;
        }

        $existing = array_values(array_filter(array_keys($good), fn ($n) => is_file($this->entryFile($slug, $n))));
        if ($existing !== [] && ! $replace) {
            $result['confirm'] = $existing;
        } else {
            File::ensureDirectoryExists($this->entrantDir($slug));
            $svgs = [];
            foreach ($names as $name) {
                if (! isset($good[$name])) {
                    continue;
                }
                $svg = ContestSvg::toSvg($good[$name]['shapes']);
                file_put_contents($this->entryFile($slug, $name), $svg);
                $svgs[$name] = $svg;
                $result[in_array($name, $existing, true) ? 'replaced' : 'saved'][] = $name;
            }
            $this->saveChecks($slug, $svgs);
        }

        $result['missing'] = array_values(array_filter($names, fn ($n) => ! is_file($this->entryFile($slug, $n)) && ! (isset($good[$n]) && $result['confirm'] !== [])));
        $result['unknown'] = array_values(array_unique($result['unknown']));
        $result['repeated'] = array_values(array_unique($result['repeated']));

        return $result;
    }

    /**
     * Every <svg>…</svg> in a pasted answer, with the icon name it belongs to: its data-name,
     * or else the nearest "name.svg", heading, bold label or numbered line just before it.
     *
     * @return list<array{name: ?string, svg: string}>
     */
    public static function splitAnswer(string $text): array
    {
        preg_match_all('#<svg\b.*?</svg\s*>#is', $text, $m, PREG_OFFSET_CAPTURE);
        $out = [];
        $from = 0;
        foreach ($m[0] as [$svg, $at]) {
            $name = null;
            if (preg_match('/^<svg\b[^>]*?\bdata-name\s*=\s*["\']([^"\']*)["\']/i', $svg, $dn)) {
                $name = self::slug($dn[1]);
            }
            if ($name === null || $name === '') {
                $name = self::nameBefore(substr($text, $from, $at - $from));
            }
            $out[] = ['name' => $name === '' ? null : $name, 'svg' => $svg];
            $from = $at + strlen($svg);
        }

        return $out;
    }

    private static function nameBefore(string $gap): ?string
    {
        $patterns = [
            '/([A-Za-z0-9][A-Za-z0-9_-]*)\.svg\b/',
            '/^[ \t]*#{1,6}[ \t]*(?:\d+[.)][ \t]*)?([A-Za-z][A-Za-z0-9 _-]*?)[ \t]*$/m',
            '/\*\*(?:\d+[.)][ \t]*)?([A-Za-z][A-Za-z0-9 _-]*?)[ \t]*:?\*\*/',
            '/^[ \t]*\d+[.)][ \t]*([A-Za-z][A-Za-z0-9 _-]*?)[ \t]*:?[ \t]*$/m',
        ];
        $best = null;
        $bestAt = -1;
        foreach ($patterns as $p) {
            if (preg_match_all($p, $gap, $mm, PREG_OFFSET_CAPTURE | PREG_SET_ORDER)) {
                $last = end($mm);
                if ($last[1][1] > $bestAt) {
                    $bestAt = $last[1][1];
                    $best = $last[1][0];
                }
            }
        }

        return $best === null ? null : self::slug($best);
    }

    private static function slug(string $name): string
    {
        return trim((string) preg_replace('/[^a-z0-9]+/', '-', strtolower(trim($name))), '-');
    }

    public function removeEntry(string $slug, string $icon): void
    {
        $file = $this->entryFile($slug, $icon);
        if (is_file($file)) {
            unlink($file);
        }
        $checks = $this->readJson($this->entrantDir($slug).'/checks.json', []);
        unset($checks[$icon]);
        $this->writeChecks($slug, $checks);
    }

    /**
     * Runs the artwork checker (scripts/contest-check.mjs) on new drawings. Its notes are only
     * shown on the page, so if Node is missing the drawings are simply saved without notes.
     *
     * @param  array<string, string>  $svgs
     */
    private function saveChecks(string $slug, array $svgs): void
    {
        if ($svgs === []) {
            return;
        }
        $checks = $this->readJson($this->entrantDir($slug).'/checks.json', []);
        try {
            $run = Process::path(base_path())->timeout(60)->input(json_encode($svgs, JSON_THROW_ON_ERROR))->run(['node', 'scripts/contest-check.mjs']);
            $notes = $run->successful() ? json_decode($run->output(), true) : null;
        } catch (\Throwable) {
            $notes = null;
        }
        foreach (array_keys($svgs) as $name) {
            $checks[$name] = is_array($notes) && isset($notes[$name]) ? $notes[$name] : ['errors' => [], 'warnings' => []];
        }
        $this->writeChecks($slug, $checks);
    }

    /** @param array<string, mixed> $checks */
    private function writeChecks(string $slug, array $checks): void
    {
        if (! is_dir($this->entrantDir($slug))) {
            return;
        }
        $order = array_flip($this->iconNames());
        uksort($checks, fn ($a, $b) => ($order[$a] ?? 99) <=> ($order[$b] ?? 99));
        $this->writeJson($this->entrantDir($slug).'/checks.json', (object) $checks);
    }

    // ---------- Entrants ----------

    public function addEntrant(string $name): string
    {
        $config = $this->config();
        $base = Str::slug($name) ?: 'model';
        $slug = $base;
        for ($i = 2; in_array($slug, array_column($config['entrants'], 'slug'), true) || is_dir($this->entrantDir($slug)); $i++) {
            $slug = "{$base}-{$i}";
        }
        $config['entrants'][] = ['slug' => $slug, 'name' => trim($name)];
        $this->writeConfig($config);

        return $slug;
    }

    /** A new name only: the folder keeps its slug, so the drawings and scores stay. */
    public function renameEntrant(string $slug, string $name): void
    {
        $config = $this->config();
        foreach ($config['entrants'] as &$e) {
            if ($e['slug'] === $slug) {
                $e['name'] = trim($name);
            }
        }
        unset($e);
        $this->writeConfig($config);
    }

    /** Removes an entrant with its drawings and scores. */
    public function removeEntrant(string $slug): void
    {
        $config = $this->config();
        $config['entrants'] = array_values(array_filter($config['entrants'], fn ($e) => $e['slug'] !== $slug));
        $this->writeConfig($config);
        File::deleteDirectory($this->entrantDir($slug));

        $scores = $this->scores();
        unset($scores['stars'][$slug]);
        $scores['best'] = array_filter($scores['best'], fn ($s) => $s !== $slug);
        $this->writeScores($scores);
    }

    // ---------- Scores ----------

    /** 1 to 5 stars on one drawing; 0 clears them. */
    public function setStars(string $slug, string $icon, int $stars): void
    {
        $scores = $this->scores();
        if ($stars === 0) {
            unset($scores['stars'][$slug][$icon]);
            if (($scores['stars'][$slug] ?? null) === []) {
                unset($scores['stars'][$slug]);
            }
        } else {
            $scores['stars'][$slug][$icon] = $stars;
        }
        $this->writeScores($scores);
    }

    /** The best drawing of one icon, or none. */
    public function setBest(string $icon, ?string $slug): void
    {
        $scores = $this->scores();
        if ($slug === null) {
            unset($scores['best'][$icon]);
        } else {
            $scores['best'][$icon] = $slug;
        }
        $this->writeScores($scores);
    }

    /** @return array{stars: array<string, array<string, int>>, best: array<string, string>} */
    public function scores(): array
    {
        $s = $this->readJson($this->dir.'/scores.json', []);

        return ['stars' => (array) ($s['stars'] ?? []), 'best' => (array) ($s['best'] ?? [])];
    }

    /** @param array{stars: array<string, array<string, int>>, best: array<string, string>} $scores */
    private function writeScores(array $scores): void
    {
        $order = array_flip($this->iconNames());
        $byIcon = fn ($a, $b) => ($order[$a] ?? 99) <=> ($order[$b] ?? 99);
        foreach ($scores['stars'] as &$row) {
            uksort($row, $byIcon);
            $row = (object) $row;
        }
        unset($row);
        uksort($scores['best'], $byIcon);
        $this->writeJson($this->dir.'/scores.json', ['stars' => (object) $scores['stars'], 'best' => (object) $scores['best']]);
    }

    // ---------- Files ----------

    /** @return array{seed: string, icons: list<array{name: string, group: string}>, entrants: list<array{slug: string, name: string}>} */
    private function config(): array
    {
        $c = $this->readJson($this->dir.'/contest.json', null);
        if (! is_array($c) || ! isset($c['icons'], $c['entrants'])) {
            throw new RuntimeException('artwork/contest/contest.json is missing or broken.');
        }

        return ['seed' => (string) ($c['seed'] ?? 'haru'), 'icons' => $c['icons'], 'entrants' => $c['entrants']];
    }

    /** @param array<string, mixed> $config */
    private function writeConfig(array $config): void
    {
        $this->writeJson($this->dir.'/contest.json', $config);
    }

    private function entrantDir(string $slug): string
    {
        return $this->dir.'/entries/'.$slug;
    }

    private function entryFile(string $slug, string $icon): string
    {
        return $this->entrantDir($slug).'/'.$icon.'.svg';
    }

    private function readJson(string $path, mixed $default): mixed
    {
        if (! is_file($path)) {
            return $default;
        }

        return json_decode((string) file_get_contents($path), true) ?? $default;
    }

    private function writeJson(string $path, mixed $data): void
    {
        file_put_contents($path, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)."\n");
    }
}
