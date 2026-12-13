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
