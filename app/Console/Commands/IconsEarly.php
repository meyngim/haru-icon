<?php

namespace App\Console\Commands;

use App\Models\Icon;
use Illuminate\Console\Command;

class IconsEarly extends Command
{
    /**
     * @var string
     */
    protected $signature = 'icons:early
                            {names* : One or more icon names}
                            {--release : Make the icons free for everyone and set their release date}';

    /**
     * @var string
     */
    protected $description = 'Put icons in early access, or release them to everyone';

    public function handle(): int
    {
        /** @var list<string> $names */
        $names = array_values(array_unique($this->argument('names')));
        $release = (bool) $this->option('release');

        $found = Icon::query()->whereIn('name', $names)->pluck('name')->all();
        $missing = array_values(array_diff($names, $found));

        foreach ($missing as $name) {
            $this->error("No icon named \"{$name}\".");
        }

        if ($found === []) {
            return self::FAILURE;
        }

        $changes = $release
            ? ['is_early_access' => false, 'released_at' => now()]
            : ['is_early_access' => true, 'released_at' => null];

        Icon::query()->whereIn('name', $found)->update($changes);

        $list = implode(', ', $found);
        $this->info($release ? "Released: {$list}." : "Now early access: {$list}.");

        return $missing === [] ? self::SUCCESS : self::FAILURE;
    }
}
