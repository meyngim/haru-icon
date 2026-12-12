<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call(IconSeeder::class);

        if (User::query()->where('email', 'demo@example.com')->doesntExist()) {
            User::factory()->create([
                'name' => 'Demo',
                'email' => 'demo@example.com',
                'password' => 'password',
                'plan' => User::PLAN_EARLY,
            ]);
        }
    }
}
