<?php

namespace Tests\Feature;

use App\Services\Contest\Contest;
use App\Services\Contest\ContestSvg;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ContestTest extends TestCase
{
    private string $dir;

    protected function setUp(): void
    {
        parent::setUp();

        // Work on a copy, so the tests never touch artwork/contest.
        $this->dir = sys_get_temp_dir().'/haru-contest-'.uniqid();
        File::ensureDirectoryExists($this->dir.'/entries');
        foreach (['PROMPT.md', 'contest.json', 'scores.json'] as $file) {
            copy(base_path("artwork/contest/{$file}"), "{$this->dir}/{$file}");
        }
        $this->app->instance(Contest::class, new Contest($this->dir));
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->dir);

        parent::tearDown();
    }

    /** Pretend to be a developer's machine. CSRF checks are only skipped automatically in the testing env. */
    private function asLocal(): void
    {
        $this->app['env'] = 'local';
        $this->withoutMiddleware(PreventRequestForgery::class);
    }

    private function svg(string $name, string $body = '<path d="M5 5 H19 V19 H5 Z"/><circle id="dot" cx="19" cy="5" r="1.5" fill="#e4572e" stroke="none"/>'): string
    {
        return '<svg xmlns="http://www.w3.org/2000/svg" data-name="'.$name.'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">'.$body.'</svg>';
    }

    public function test_contest_is_hidden_outside_local(): void
    {
        $this->get('/contest')->assertNotFound();
        $this->post('/contest/stars', ['entrant' => 'deepseek', 'icon' => 'cat-sleeping', 'stars' => 5])->assertNotFound();
        $this->post('/contest/entrants/deepseek/answer', ['text' => $this->svg('cat-sleeping')])->assertNotFound();
        $this->assertFileDoesNotExist($this->dir.'/entries/deepseek/cat-sleeping.svg');
    }

    public function test_page_shows_the_prompt_icons_and_empty_entrants(): void
    {
        $this->asLocal();

        $this->get('/contest')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('Contest/Index')
            ->where('prompt', fn (string $p) => str_contains($p, 'Start with cat-sleeping.'))
            ->has('icons', 30)
            ->where('icons.0', ['name' => 'cat-sleeping', 'group' => 'Cats'])
            ->where('icons.29.name', 'dog-howling')
            ->has('entrants.0', fn (Assert $e) => $e->hasAll(['slug', 'name', 'entries'])->etc())
            ->has('scores.stars')
            ->has('scores.best')
        );
    }

    public function test_contest_stays_out_of_the_library(): void
    {
        $catalog = json_decode((string) file_get_contents(base_path('artwork/catalog.json')), true);
        $this->assertArrayNotHasKey('contest', $catalog['icons']);
        $this->assertStringNotContainsString('artwork/contest', (string) file_get_contents(base_path('scripts/build.mjs')));
    }

    public function test_a_pasted_answer_is_split_by_name(): void
    {
        $text = "Here you go.\n\n```svg\n".$this->svg('cat-sleeping')."\n```\n\n"
            ."### 2. Cat stretching\n```svg\n".str_replace(' data-name="cat-stretching"', '', $this->svg('cat-stretching'))."\n```\n"
            ."cat-walking.svg\n".str_replace(' data-name="cat-walking"', '', $this->svg('cat-walking'))."\n"
            ."**4. Cat pouncing**\n".str_replace(' data-name="cat-pouncing"', '', $this->svg('cat-pouncing'))."\n"
            .$this->svg('dragon')."\n"
            .'<svg viewBox="0 0 24 24"><path d="M1 1 H2"/></svg>';

        $this->assertSame(
            ['cat-sleeping', 'cat-stretching', 'cat-walking', 'cat-pouncing', 'dragon', null],
            array_column(Contest::splitAnswer($text), 'name'),
        );
    }

    public function test_pasting_an_answer_saves_known_icons_and_reports_the_rest(): void
    {
        $this->asLocal();

        $text = $this->svg('cat-sleeping').$this->svg('cat-playing').$this->svg('dragon').$this->svg('elephant-walking', '<text>no shapes</text>');
        $this->post('/contest/entrants/deepseek/answer', ['text' => $text])
            ->assertRedirect()
            ->assertSessionHas('contest.result', fn (array $r) => $r['saved'] === ['cat-sleeping', 'cat-playing']
                && $r['unknown'] === ['dragon']
                && $r['invalid'][0]['name'] === 'elephant-walking'
                && count($r['missing']) === 28
                && ! in_array('cat-sleeping', $r['missing'], true));

        $this->assertFileExists($this->dir.'/entries/deepseek/cat-sleeping.svg');
        $this->assertFileExists($this->dir.'/entries/deepseek/checks.json');

        $this->get('/contest')->assertInertia(fn (Assert $page) => $page
            ->where('entrants.3.slug', 'deepseek')
            ->has('entrants.3.entries.cat-sleeping.shapes', 2)
            ->has('entrants.3.entries.cat-sleeping.notes')
            ->has('entrants.3.entries.cat-playing')
        );
    }

    public function test_a_repeated_icon_asks_before_it_replaces(): void
    {
        $this->asLocal();
        $this->post('/contest/entrants/deepseek/answer', ['text' => $this->svg('cat-sleeping')]);
        $first = (string) file_get_contents($this->dir.'/entries/deepseek/cat-sleeping.svg');

        $newer = $this->svg('cat-sleeping', '<circle cx="12" cy="12" r="8"/><circle id="dot" cx="12" cy="4" r="1.5"/>');
        $this->post('/contest/entrants/deepseek/answer', ['text' => $newer])
            ->assertSessionHas('contest.result', fn (array $r) => $r['confirm'] === ['cat-sleeping'] && $r['saved'] === []);
        $this->assertSame($first, file_get_contents($this->dir.'/entries/deepseek/cat-sleeping.svg'));

        $this->post('/contest/entrants/deepseek/answer', ['text' => $newer, 'replace' => true])
            ->assertSessionHas('contest.result', fn (array $r) => $r['replaced'] === ['cat-sleeping']);
        $this->assertStringContainsString('<circle cx="12" cy="12" r="8"/>', (string) file_get_contents($this->dir.'/entries/deepseek/cat-sleeping.svg'));
    }

    public function test_unsafe_svg_is_rebuilt_from_the_allowlist(): void
    {
        $evil = '<svg viewBox="0 0 24 24" onload="alert(1)"><script>alert(2)</script>'
            .'<style>path{fill:red}</style><foreignObject><div>hi</div></foreignObject>'
            .'<g transform="rotate(4)"><path d="M4 4 L20 20" onclick="alert(3)" style="x" class="y"/></g>'
            .'<a href="javascript:alert(4)"><rect x="4" y="4" width="16" height="16" rx="2"/></a>'
            .'<image href="http://example.com/x.png"/>'
            .'<path d="M4 4 url(#x)"/>'
            .'<circle cx="12" cy="12" r="javascript:1"/>'
            .'<use href="#a"/>'
            .'<circle id="dot" cx="20" cy="20" r="9" fill="blue"/><circle id="dot" cx="4" cy="4" r="1.5"/>'
            .'</svg>';

        $clean = ContestSvg::clean($evil);
        $this->assertIsArray($clean);
        $this->assertSame(['path', 'rect', 'circle'], array_column($clean['shapes'], 'tag'));
        $this->assertSame(['id' => 'dot', 'cx' => '20', 'cy' => '20', 'r' => '1.5'], $clean['shapes'][2]['attrs']);

        $svg = ContestSvg::toSvg($clean['shapes']);
        foreach (['script', 'alert', 'onload', 'onclick', 'style', 'href', 'javascript', 'transform', 'class', 'foreignObject', 'image', 'url(', 'blue'] as $bad) {
            $this->assertStringNotContainsStringIgnoringCase($bad, $svg);
        }

        $this->assertIsString(ContestSvg::clean('<svg>'.str_repeat('<path d="M1 1 H2"/>', 100).'</svg>'));
        $this->assertIsString(ContestSvg::clean('<svg>'.str_repeat(' ', ContestSvg::MAX_BYTES).'</svg>'));
    }

    public function test_scores_and_best_picks_are_saved(): void
    {
        $this->asLocal();

        $this->post('/contest/stars', ['entrant' => 'deepseek', 'icon' => 'cat-sleeping', 'stars' => 4])->assertRedirect();
        $this->post('/contest/stars', ['entrant' => 'kimi', 'icon' => 'cat-sleeping', 'stars' => 2])->assertRedirect();
        $this->post('/contest/stars', ['entrant' => 'kimi', 'icon' => 'cat-sleeping', 'stars' => 0])->assertRedirect();
        $this->post('/contest/best', ['icon' => 'cat-sleeping', 'entrant' => 'deepseek'])->assertRedirect();
        $this->post('/contest/stars', ['entrant' => 'deepseek', 'icon' => 'cat-sleeping', 'stars' => 6])->assertSessionHasErrors('stars');
        $this->post('/contest/stars', ['entrant' => 'nobody', 'icon' => 'cat-sleeping', 'stars' => 3])->assertNotFound();

        $saved = json_decode((string) file_get_contents($this->dir.'/scores.json'), true);
        $this->assertSame(['deepseek' => ['cat-sleeping' => 4]], $saved['stars']);
        $this->assertSame(['cat-sleeping' => 'deepseek'], $saved['best']);

        $this->get('/contest')->assertInertia(fn (Assert $page) => $page
            ->where('scores.stars.deepseek.cat-sleeping', 4)
            ->where('scores.best.cat-sleeping', 'deepseek')
        );
    }

    public function test_entrants_can_be_added_renamed_and_removed(): void
    {
        $this->asLocal();

        $this->post('/contest/entrants', ['name' => 'Test Model 2'])->assertRedirect();
        $this->put('/contest/entrants/test-model-2', ['name' => 'Renamed'])->assertRedirect();
        $this->post('/contest/entrants/test-model-2/answer', ['text' => $this->svg('cat-sleeping')]);
        $this->post('/contest/stars', ['entrant' => 'test-model-2', 'icon' => 'cat-sleeping', 'stars' => 5]);

        $config = json_decode((string) file_get_contents($this->dir.'/contest.json'), true);
        $this->assertSame(['slug' => 'test-model-2', 'name' => 'Renamed'], end($config['entrants']));

        $this->delete('/contest/entrants/test-model-2')->assertRedirect();
        $this->assertDirectoryDoesNotExist($this->dir.'/entries/test-model-2');
        $this->assertArrayNotHasKey('test-model-2', json_decode((string) file_get_contents($this->dir.'/scores.json'), true)['stars']);
    }
}
