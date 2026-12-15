<?php

namespace Tests\Feature;

use Tests\TestCase;

class SiteTest extends TestCase
{
    public function test_pricing_page_is_gone_for_now(): void
    {
        $this->get('/pricing')->assertNotFound();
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
