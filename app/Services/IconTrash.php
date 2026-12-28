<?php

namespace App\Services;

use App\Models\Icon;
use Closure;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use RuntimeException;

/**
 * Deletes icons from the artwork during local review, and puts them back.
 *
 * A delete takes the drawing (artwork/outline), its catalog.json entry, its artwork.json entry and
 * its row in the icons table. Everything needed to undo it is kept in one file per icon under
 * storage/app/private/deleted-icons, which is not in git. The generated files (icons/, packages/,
 * svg/ and database/data/icons.json) follow with the next `npm run icons:build`.
 */
class IconTrash
{
    /**
     * Icons that the site's own buttons, the docs or the Flutter tests use by name. Deleting one
     * would break the build, so they stay until that use is changed. IconTrashTest keeps this list right.
     */
    public const IN_USE = [
        'arrow-right', 'bell', 'camera', 'check', 'close', 'copy', 'download', 'eye', 'folder', 'heart',
        'image', 'loader', 'menu', 'refresh', 'save', 'search', 'send', 'settings', 'share', 'user',
    ];

    private readonly string $root;

    private readonly string $trash;

    public function __construct(?string $root = null, ?string $trash = null)
    {
        $this->root = rtrim($root ?? base_path(), '/');
        $this->trash = rtrim($trash ?? storage_path('app/private/deleted-icons'), '/');
    }

    /** Whether the artwork has an icon with this name. Only names that pass here ever become a path. */
    public function has(string $name): bool
    {
        return isset($this->readJson('artwork/catalog.json')['icons'][$name]);
    }

    public function isDeleted(string $name): bool
    {
        return in_array($name, array_column($this->records(), 'name'), true);
    }

    /**
     * Deleted icons, the last one first, in the shape of an artwork.json entry.
     *
     * @return list<array<string, mixed>>
     */
    public function deleted(): array
    {
        return array_values(array_filter(array_map(
            fn (array $record) => $record['artwork'] === null ? null : [...$record['artwork'], 'status' => $record['catalog']['status'] ?? 'draft'],
            $this->records(),
        )));
    }

    public function delete(string $name): void
    {
        $this->locked(function () use ($name) {
            $catalog = $this->readJson('artwork/catalog.json');
            if (! isset($catalog['icons'][$name])) {
                throw new RuntimeException("There is no icon called \"{$name}\".");
            }
            if (in_array($name, self::IN_USE, true)) {
                throw new RuntimeException("The site itself uses \"{$name}\", so it can't be deleted here.");
            }

            $artwork = $this->readJson('database/data/artwork.json');
            $at = array_search($name, array_column($artwork['icons'], 'name'), true);
            $svg = $this->svgPath($name);
            $row = Icon::query()->toBase()->where('name', $name)->first();

            // First keep everything, then take it away.
            File::ensureDirectoryExists($this->trash);
            $this->write($this->recordPath($name), $this->encode([
                'name' => $name,
                'deleted_at' => microtime(true),
                'svg' => is_file($svg) ? file_get_contents($svg) : null,
                'catalog' => $catalog['icons'][$name],
                'artwork' => $at === false ? null : $artwork['icons'][$at],
                'row' => $row === null ? null : array_diff_key((array) $row, ['id' => true]),
                'before' => $this->namesBefore($name, array_keys($catalog['icons'])),
            ]));

            unset($catalog['icons'][$name]);
            $this->writeJson('artwork/catalog.json', $catalog);
            if ($at !== false) {
                array_splice($artwork['icons'], $at, 1);
                $this->writeJson('database/data/artwork.json', $artwork);
            }
            File::delete($svg);
            Icon::query()->where('name', $name)->delete();
        });
    }

    /** Puts a deleted icon back where it was. */
    public function restore(string $name): void
    {
        $this->locked(function () use ($name) {
            $record = array_column($this->records(), null, 'name')[$name] ?? null;
            if ($record === null) {
                throw new RuntimeException("\"{$name}\" is not in the deleted icons.");
            }
            $catalog = $this->readJson('artwork/catalog.json');
            if (isset($catalog['icons'][$name]) || is_file($this->svgPath($name))) {
                throw new RuntimeException("There is a new icon called \"{$name}\" now, so the old one can't come back.");
            }

            if ($record['svg'] !== null) {
                $this->write($this->svgPath($name), $record['svg']);
            }
            // After the last icon that used to come before it.
            $names = array_keys($catalog['icons']);
            $earlier = array_keys(array_intersect($names, $record['before']));
            $at = $earlier === [] ? 0 : end($earlier) + 1;
            $catalog['icons'] = array_slice($catalog['icons'], 0, $at, true) + [$name => $record['catalog']] + $catalog['icons'];
            $this->writeJson('artwork/catalog.json', $catalog);

            if ($record['artwork'] !== null) {
                $artwork = $this->readJson('database/data/artwork.json');
                $order = array_flip(array_keys($catalog['icons']));
                $icons = array_filter($artwork['icons'], fn (array $icon) => $icon['name'] !== $name);
                $icons[] = $record['artwork'];
                usort($icons, fn (array $a, array $b) => ($order[$a['name']] ?? PHP_INT_MAX) <=> ($order[$b['name']] ?? PHP_INT_MAX));
                $artwork['icons'] = $icons;
                $this->writeJson('database/data/artwork.json', $artwork);
            }
            if ($record['row'] !== null) {
                DB::table('icons')->updateOrInsert(['name' => $name], $record['row']);
            }
            File::delete($this->recordPath($name));
        });
    }

    /**
     * Every icon that comes before this one, counting deleted icons too, so several deletes can be
     * undone in any order.
     *
     * @param  list<string>  $names
     * @return list<string>
     */
    private function namesBefore(string $name, array $names): array
    {
        $before = array_slice($names, 0, (int) array_search($name, $names, true));
        foreach ($this->records() as $record) {
            if ($record['name'] !== $name && ! in_array($name, $record['before'], true)) {
                $before[] = $record['name'];
            }
        }

        return $before;
    }

    /** @return list<array<string, mixed>> the last deleted first */
    private function records(): array
    {
        $records = array_map(
            fn (string $file) => json_decode((string) file_get_contents($file), true, flags: JSON_THROW_ON_ERROR),
            glob($this->trash.'/*.json') ?: [],
        );
        usort($records, fn (array $a, array $b) => $b['deleted_at'] <=> $a['deleted_at']);

        return $records;
    }

    /** One change at a time: `php artisan serve` can answer several requests at once. */
    private function locked(Closure $change): void
    {
        File::ensureDirectoryExists($this->trash);
        $lock = fopen($this->trash.'/.lock', 'c');
        if ($lock === false || ! flock($lock, LOCK_EX)) {
            throw new RuntimeException('The deleted icons folder in storage/ is not writable.');
        }
        try {
            $change();
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }

    private function svgPath(string $name): string
    {
        return "{$this->root}/artwork/outline/{$name}.svg";
    }

    private function recordPath(string $name): string
    {
        return "{$this->trash}/{$name}.json";
    }

    /** @return array<string, mixed> */
    private function readJson(string $file): array
    {
        return json_decode((string) file_get_contents("{$this->root}/{$file}"), true, flags: JSON_THROW_ON_ERROR);
    }

    /** @param array<string, mixed> $data */
    private function writeJson(string $file, array $data): void
    {
        $this->write("{$this->root}/{$file}", $this->encode($data));
    }

    /**
     * The same text as JSON.stringify(data, null, 1) in the artwork scripts, so git only shows the icon that changed.
     *
     * @param  array<string, mixed>  $data
     */
    private function encode(array $data): string
    {
        $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_LINE_TERMINATORS | JSON_THROW_ON_ERROR);

        return preg_replace_callback('/^(?: {4})+/m', fn (array $m) => str_repeat(' ', intdiv(strlen($m[0]), 4)), $json)."\n";
    }

    /** Writes the whole file or nothing, so a stop halfway never leaves a broken file. */
    private function write(string $path, string $text): void
    {
        File::replace($path, $text, 0666 & ~umask());
    }
}
