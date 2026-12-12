<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SiteTest extends TestCase
{
    public function test_pricing_is_a_static_page(): void
    {
        $this->get('/pricing')->assertOk()->assertInertia(fn (Assert $page) => $page->component('Pricing'));
    }

    public function test_sign_in_pages_are_gone_for_now(): void
    {
        foreach (['/login', '/register', '/account'] as $url) {
            $this->get($url)->assertNotFound();
        }
        $this->post('/logout')->assertNotFound();
    }

    public function test_health_check(): void
    {
        $this->get('/up')->assertOk();
    }
}
