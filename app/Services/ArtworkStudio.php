<?php

namespace App\Services;

use Database\Seeders\IconSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Process;
use RuntimeException;

/**
 * Local artwork review: reads every drawn icon with its check results,
 * and records a review by running the artwork scripts.
 */
class ArtworkStudio
{
    public const STATUSES = ['draft', 'approved', 'needs-work'];

    /**
     * Style constants, categories and every icon (any status) from database/data/artwork.json.
     *
     * @return array{style: array<string, mixed>, categories: list<string>, icons: list<array<string, mixed>>}
     */
    public function data(): array
    {
        $path = base_path('database/data/artwork.json');

        if (! is_file($path)) {
            throw new RuntimeException('Artwork data not found. Run `npm run icons:build` first.');
        }

        return json_decode((string) file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);
    }

    public function has(string $name): bool
    {
        foreach ($this->data()['icons'] as $icon) {
            if ($icon['name'] === $name) {
                return true;
            }
        }

        return false;
    }

    /**
     * Save a review to artwork/catalog.json, rebuild every output, and reload the icons table,
     * so an approved icon shows up on the site straight away.
     */
    public function review(string $name, string $status, ?string $note): void
    {
        $set = ['node', 'scripts/artwork.mjs', '--set', $name, '--status', $status];
        if ($note !== null && trim($note) !== '') {
            array_push($set, '--note', $note);
        }

        foreach ([$set, ['node', 'scripts/build.mjs']] as $command) {
            $result = Process::path(base_path())->timeout(120)->run($command);

            if ($result->failed()) {
                throw new RuntimeException(trim($result->errorOutput() ?: $result->output()) ?: 'The artwork script failed.');
            }
        }

        Artisan::call('db:seed', ['--class' => IconSeeder::class, '--force' => true]);
    }
}
