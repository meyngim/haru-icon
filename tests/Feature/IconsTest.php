<?php

namespace Tests\Feature;

use App\Models\Icon;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class IconsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Icon::factory()->create(['name' => 'bell', 'sort' => 1]);
        Icon::factory()->early()->create(['name' => 'rocket', 'sort' => 2, 'd' => 'M1 1 L2 2']);
    }

    public function test_guests_see_locked_cards_without_drawings(): void
    {
        $this->get('/icons')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Icons/Index')
                ->has('icons', 2)
                ->where('icons.0.name', 'bell')
                ->where('icons.0.locked', false)
                ->whereNot('icons.0.d', null)
                ->where('icons.1.name', 'rocket')
                ->where('icons.1.locked', true)
                ->where('icons.1.earlyAccess', true)
                ->where('icons.1.d', null)
                ->where('icons.1.dot', null)
            );
    }

    public function test_free_users_do_not_get_early_drawings(): void
    {
        $this->actingAs(User::factory()->create())
            ->get('/icons')
            ->assertInertia(fn (Assert $page) => $page
                ->where('icons.1.locked', true)
                ->where('icons.1.d', null)
            );
    }

    public function test_early_users_get_early_drawings(): void
    {
        $this->actingAs(User::factory()->early()->create())
            ->get('/icons')
            ->assertInertia(fn (Assert $page) => $page
                ->where('icons.1.locked', false)
                ->where('icons.1.d', 'M1 1 L2 2')
            );
    }

    public function test_detail_page_hides_locked_drawing_and_links_neighbours(): void
    {
        $this->get('/icons/rocket')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Icons/Show')
                ->where('icon.locked', true)
                ->where('icon.d', null)
                ->where('prev', 'bell')
                ->where('next', null)
            );

        $this->assertStringNotContainsString('M1 1 L2 2', $this->get('/icons/rocket')->getContent());
    }

    public function test_unknown_icon_is_not_found(): void
    {
        $this->get('/icons/nope')->assertNotFound();
    }

    public function test_command_marks_and_releases_icons(): void
    {
        $this->artisan('icons:early', ['names' => ['bell']])->assertSuccessful();
        $this->assertTrue(Icon::query()->where('name', 'bell')->value('is_early_access'));

        $this->artisan('icons:early', ['names' => ['bell', 'rocket'], '--release' => true])->assertSuccessful();

        $this->assertSame(0, Icon::query()->where('is_early_access', true)->count());
        $this->assertNotNull(Icon::query()->where('name', 'rocket')->value('released_at'));
    }

    public function test_command_fails_for_unknown_names(): void
    {
        $this->artisan('icons:early', ['names' => ['nope']])->assertFailed();
    }
}
