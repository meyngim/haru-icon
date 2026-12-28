<?php

namespace App\Services;

use App\Models\Icon;
use Illuminate\Support\Collection;

/**
 * Turns icons into Inertia props. Every icon is free and fully drawn.
 */
class IconCatalog
{
    /**
     * All icons, in library order, ready for the browse grid.
     *
     * @return list<array<string, mixed>>
     */
    public function all(): array
    {
        return $this->ordered()
            ->map(fn (Icon $icon) => $this->present($icon))
            ->values()
            ->all();
    }

    /**
     * Icons still waiting for review (drafts and needs-work), straight from the artwork data,
     * so a designer can browse them with the shipped ones. Only for local review: see IconController.
     *
     * @return list<array<string, mixed>>
     */
    public function drafts(): array
    {
        $path = base_path('database/data/artwork.json');
        if (! is_file($path)) {
            return [];
        }
        $data = json_decode((string) file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);
        $out = [];
        foreach ($data['icons'] ?? [] as $icon) {
            if (($icon['status'] ?? null) === 'approved' || ! empty($icon['errors'])) {
                continue;
            }
            $out[] = $this->presentArtwork($icon);
        }

        return $out;
    }

    /**
     * The props for one entry of the artwork data, with its review status.
     *
     * @param  array<string, mixed>  $icon
     * @return array<string, mixed>
     */
    public function presentArtwork(array $icon): array
    {
        return [
            'name' => $icon['name'],
            'group' => $icon['group'],
            'hint' => $icon['hint'] ?? 'idle, active',
            'gesture' => $icon['gesture'],
            'loop' => $icon['loop'] ?? null,
            'origin' => $icon['origin'] ?? null,
            'd' => $icon['d'],
            'dot' => $icon['dot'],
            'part' => $icon['part'] ?? null,
            'track' => $icon['track'] ?? null,
            'area' => $icon['area'] ?? null,
            'inner' => $icon['inner'] ?? null,
            'cross' => $icon['cross'] ?? null,
            'status' => $icon['status'],
        ];
    }

    /**
     * One icon with its neighbours, ready for the detail page.
     *
     * @return array{icon: array<string, mixed>, prev: string|null, next: string|null, related: list<array<string, mixed>>}|null
     */
    public function find(string $name): ?array
    {
        $icons = $this->ordered();
        $index = $icons->search(fn (Icon $icon) => $icon->name === $name);

        if ($index === false) {
            return null;
        }

        $icon = $icons[$index];

        return [
            'icon' => $this->present($icon),
            'prev' => $icons->get($index - 1)?->name,
            'next' => $icons->get($index + 1)?->name,
            'related' => $icons
                ->filter(fn (Icon $other) => $other->group === $icon->group && $other->name !== $icon->name)
                ->take(8)
                ->map(fn (Icon $other) => $this->present($other))
                ->values()
                ->all(),
        ];
    }

    /**
     * The props for one icon.
     *
     * @return array<string, mixed>
     */
    public function present(Icon $icon): array
    {
        return [
            'name' => $icon->name,
            'group' => $icon->group,
            'hint' => $icon->hint,
            'gesture' => $icon->gesture,
            'loop' => $icon->loop,
            'origin' => $icon->origin,
            'd' => $icon->d,
            'dot' => $icon->dot,
            'part' => $icon->part,
            'track' => $icon->track,
            'area' => $icon->area,
            'inner' => $icon->inner,
            'cross' => $icon->cross,
        ];
    }

    /**
     * @return Collection<int, Icon>
     */
    private function ordered(): Collection
    {
        return Icon::query()->ordered()->get()->values();
    }
}
