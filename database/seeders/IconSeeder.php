<?php

namespace Database\Seeders;

use App\Models\Icon;
use Illuminate\Database\Seeder;
use RuntimeException;

class IconSeeder extends Seeder
{
    /**
     * Load the generated icon data into the icons table.
     *
     * Existing rows are updated by name, so re-seeding is safe. Rows for icons
     * that are no longer in the data (renamed, or sent back for rework) are removed.
     */
    public function run(): void
    {
        $path = base_path('database/data/icons.json');

        if (! is_file($path)) {
            throw new RuntimeException("Icon data not found at {$path}. Run `npm run icons:build` first.");
        }

        /** @var list<array<string, mixed>> $data */
        $data = json_decode((string) file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);

        $now = now();

        $rows = array_map(fn (array $icon, int $index) => [
            'name' => $icon['name'],
            'group' => $icon['group'],
            'hint' => $icon['hint'],
            'gesture' => $icon['gesture'],
            'loop' => $icon['loop'] ?? null,
            'origin' => isset($icon['origin']) ? json_encode($icon['origin']) : null,
            'd' => $icon['d'],
            'dot' => json_encode($icon['dot']),
            'part' => $icon['part'] ?? null,
            'track' => $icon['track'] ?? null,
            'area' => $icon['area'] ?? null,
            'inner' => $icon['inner'] ?? null,
            'cross' => $icon['cross'] ?? null,
            'sort' => $icon['sort'] ?? $index,
            'created_at' => $now,
            'updated_at' => $now,
        ], $data, array_keys($data));

        Icon::query()->upsert(
            $rows,
            ['name'],
            ['group', 'hint', 'gesture', 'loop', 'origin', 'd', 'dot', 'part', 'track', 'area', 'inner', 'cross', 'sort', 'updated_at'],
        );

        Icon::query()->whereNotIn('name', array_column($rows, 'name'))->delete();

        $this->command?->info(count($rows).' icons seeded.');
    }
}
