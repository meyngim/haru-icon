<?php

namespace Tests\Feature;

use App\Models\Icon;
use Database\Seeders\IconSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class IconsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Icon::factory()->create(['name' => 'bell', 'group' => 'Feedback', 'sort' => 1]);
        Icon::factory()->create(['name' => 'heart', 'group' => 'Feedback', 'sort' => 2]);
        Icon::factory()->create(['name' => 'rocket', 'group' => 'Everyday', 'sort' => 3, 'd' => 'M1 1 L2 2']);
    }

    public function test_home_lists_every_icon_for_the_live_demo(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Home')
                ->has('icons', 3)
                ->where('icons.0.name', 'bell')
            );
    }

    public function test_browse_lists_every_icon_with_its_drawing(): void
    {
        $this->get('/icons')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Icons/Index')
                ->has('icons', 3)
                ->where('icons.2.name', 'rocket')
                ->where('icons.2.d', 'M1 1 L2 2')
                ->has('icons.2.dot', 2)
                ->missing('icons.2.locked')
            );
    }

    public function test_browse_accepts_settings_in_the_query_string(): void
    {
        $this->get('/icons?q=bell&group=Feedback&state=loading&size=48&stroke=2&accent=4c8dff')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Icons/Index')->has('icons', 3));
    }

    public function test_detail_page_has_the_drawing_neighbours_and_related_icons(): void
    {
        $this->get('/icons/heart')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Icons/Show')
                ->where('icon.name', 'heart')
                ->where('prev', 'bell')
                ->where('next', 'rocket')
                ->has('related', 1)
                ->where('related.0.name', 'bell')
            );
    }

    public function test_first_and_last_icons_have_one_neighbour(): void
    {
        $this->get('/icons/bell')->assertInertia(fn (Assert $page) => $page->where('prev', null)->where('next', 'heart'));
        $this->get('/icons/rocket')->assertInertia(fn (Assert $page) => $page->where('prev', 'heart')->where('next', null)->has('related', 0));
    }

    public function test_unknown_icon_is_not_found(): void
    {
        $this->get('/icons/nope')->assertNotFound();
    }

    public function test_seeding_loads_the_data_and_drops_icons_that_left_it(): void
    {
        $this->seed(IconSeeder::class);

        $this->assertDatabaseHas('icons', ['name' => 'bell']);
        $this->assertDatabaseMissing('icons', ['name' => 'not-an-icon']);
        $this->assertSame(count(json_decode((string) file_get_contents(base_path('database/data/icons.json')), true)), Icon::count());
    }

    public function test_drafts_are_only_sent_for_local_review(): void
    {
        $this->get('/icons')->assertInertia(fn (Assert $page) => $page->where('drafts', null));

        $drafts = collect(json_decode((string) file_get_contents(base_path('database/data/artwork.json')), true)['icons'])
            ->where('status', 'draft')->count();

        $this->app['env'] = 'local';
        $this->get('/icons')->assertInertia(fn (Assert $page) => $drafts > 0
            ? $page->has('drafts.0', fn (Assert $icon) => $icon->where('status', 'draft')->etc())
            : $page->where('drafts', [])
        );
    }
}
