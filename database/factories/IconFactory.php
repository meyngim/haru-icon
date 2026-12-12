<?php

namespace Database\Factories;

use App\Models\Icon;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Icon>
 */
class IconFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->unique()->slug(2),
            'group' => 'Everyday',
            'hint' => 'idle, active',
            'gesture' => 'pop',
            'loop' => null,
            'origin' => null,
            'd' => 'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18Z',
            'dot' => [18.36, 5.64],
            'sort' => fake()->numberBetween(0, 1000),
        ];
    }
}
