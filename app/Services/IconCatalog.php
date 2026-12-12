<?php

namespace App\Services;

use App\Models\Icon;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * Turns icons into Inertia props and decides what each visitor may see.
 *
 * Every icon is listed, so locked ones can show as "Early access" cards.
 * The drawing (path data and dot) of an early access icon is only sent to
 * users on the early plan.
 */
class IconCatalog
{
    public function canUse(Icon $icon, ?User $user): bool
    {
        return ! $icon->is_early_access || ($user?->hasEarlyAccess() ?? false);
    }

    /**
     * All icons, in library order, ready for the browse grid.
     *
     * @return list<array<string, mixed>>
     */
    public function all(?User $user): array
    {
        return $this->ordered()
            ->map(fn (Icon $icon) => $this->present($icon, $user))
            ->values()
            ->all();
    }

    /**
     * One icon with its neighbours, ready for the detail page.
     *
     * @return array{icon: array<string, mixed>, prev: string|null, next: string|null}|null
     */
    public function find(string $name, ?User $user): ?array
    {
        $icons = $this->ordered();
        $index = $icons->search(fn (Icon $icon) => $icon->name === $name);

        if ($index === false) {
            return null;
        }

        return [
            'icon' => $this->present($icons[$index], $user),
            'prev' => $icons->get($index - 1)?->name,
            'next' => $icons->get($index + 1)?->name,
        ];
    }

    /**
     * The props for one icon. Locked icons carry no drawing.
     *
     * @return array<string, mixed>
     */
    public function present(Icon $icon, ?User $user): array
    {
        $unlocked = $this->canUse($icon, $user);

        return [
            'name' => $icon->name,
            'group' => $icon->group,
            'hint' => $icon->hint,
            'gesture' => $icon->gesture,
            'loop' => $icon->loop,
            'earlyAccess' => $icon->is_early_access,
            'locked' => ! $unlocked,
            'origin' => $unlocked ? $icon->origin : null,
            'd' => $unlocked ? $icon->d : null,
            'dot' => $unlocked ? $icon->dot : null,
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
