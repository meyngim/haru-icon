<?php

namespace Tests\Unit;

use App\Models\User;
use Tests\TestCase;

class UserPlanTest extends TestCase
{
    public function test_only_the_early_plan_has_early_access(): void
    {
        $this->assertTrue((new User(['plan' => User::PLAN_EARLY]))->hasEarlyAccess());
        $this->assertFalse((new User(['plan' => User::PLAN_FREE]))->hasEarlyAccess());
    }
}
