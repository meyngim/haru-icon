<?php

namespace Tests\Feature;

use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Process;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StudioTest extends TestCase
{
    use RefreshDatabase;

    /** Pretend to be a developer's machine. CSRF checks are only skipped automatically in the testing env. */
    private function asLocal(): void
    {
        $this->app['env'] = 'local';
        $this->withoutMiddleware(PreventRequestForgery::class);
    }

    public function test_studio_is_hidden_outside_local(): void
    {
        $this->get('/studio')->assertNotFound();
        $this->post('/studio/bell', ['status' => 'approved'])->assertNotFound();
    }

    public function test_studio_lists_every_icon_with_its_checks(): void
    {
        $this->asLocal();

        $this->get('/studio')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('Studio/Index')
            ->has('style.stroke')
            ->has('categories')
            ->has('icons.0', fn (Assert $icon) => $icon
                ->hasAll(['name', 'group', 'status', 'tags', 'errors', 'warnings', 'd', 'dot'])
                ->etc())
        );
    }

    public function test_a_review_runs_the_artwork_scripts(): void
    {
        $this->asLocal();
        Process::fake();

        $this->from('/studio')
            ->post('/studio/bell', ['status' => 'needs-work', 'note' => 'Clapper too small'])
            ->assertRedirect('/studio');

        Process::assertRan(fn ($process) => $process->command === ['node', 'scripts/artwork.mjs', '--set', 'bell', '--status', 'needs-work', '--note', 'Clapper too small']);
        Process::assertRan(fn ($process) => $process->command === ['node', 'scripts/build.mjs']);
    }

    public function test_a_review_needs_a_known_icon_and_status(): void
    {
        $this->asLocal();
        Process::fake();

        $this->post('/studio/not-an-icon', ['status' => 'approved'])->assertNotFound();
        $this->post('/studio/bell', ['status' => 'shipped'])->assertSessionHasErrors('status');
        Process::assertNothingRan();
    }

    public function test_a_failed_script_is_shown_to_the_reviewer(): void
    {
        $this->asLocal();
        Process::fake(['*' => Process::result(errorOutput: 'bell: --status must be one of …', exitCode: 1)]);

        $this->from('/studio')
            ->post('/studio/bell', ['status' => 'approved'])
            ->assertRedirect('/studio')
            ->assertSessionHasErrors('review');
    }
}
