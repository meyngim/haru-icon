<?php

namespace Tests\Feature;

use App\Models\Icon;
use App\Services\IconTrash;
use Database\Seeders\IconSeeder;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class IconTrashTest extends TestCase
{
    use RefreshDatabase;

    private string $dir;

    /** @var list<string> */
    private array $names;

    protected function setUp(): void
    {
        parent::setUp();

        // Work on a copy, so the tests never touch the artwork.
        $this->dir = sys_get_temp_dir().'/haru-trash-'.uniqid();
        foreach (['artwork/catalog.json', 'database/data/artwork.json'] as $file) {
            File::ensureDirectoryExists(dirname("{$this->dir}/{$file}"));
            copy(base_path($file), "{$this->dir}/{$file}");
        }
        File::copyDirectory(base_path('artwork/outline'), "{$this->dir}/artwork/outline");
        $this->app->instance(IconTrash::class, new IconTrash($this->dir, "{$this->dir}/trash"));

        $this->seed(IconSeeder::class);
        // Icons next to each other that may be deleted, whatever the library holds now.
        $this->names = array_values(array_diff(array_keys($this->catalog()), IconTrash::IN_USE));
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

    /** @return array<string, array<string, mixed>> */
    private function catalog(): array
    {
        return json_decode((string) file_get_contents("{$this->dir}/artwork/catalog.json"), true)['icons'];
    }

    /** @return array<string, string> what every artwork file holds */
    private function files(): array
    {
        $out = [];
        foreach (File::allFiles("{$this->dir}/artwork") as $file) {
            $out[$file->getRelativePathname()] = md5_file($file->getPathname());
        }
        $out['artwork.json'] = md5_file("{$this->dir}/database/data/artwork.json");
        ksort($out);

        return $out;
    }

    /** @return array<int, array<string, mixed>> */
    private function rows(): array
    {
        return Icon::query()->toBase()->orderBy('sort')->get()->map(fn ($row) => array_diff_key((array) $row, ['id' => true]))->all();
    }

    private function firstWithStatus(string $status): string
    {
        $catalog = $this->catalog();
        $found = array_filter($this->names, fn (string $n) => $catalog[$n]['status'] === $status);
        if ($found === []) {
            $this->markTestSkipped("No {$status} icons left.");
        }

        return array_values($found)[0];
    }

    public function test_icons_can_only_be_deleted_on_the_own_machine(): void
    {
        $name = $this->names[0];
        $before = $this->files();

        $this->get('/icons')->assertInertia(fn (Assert $page) => $page->where('trash', null));
        $this->delete("/icons/{$name}")->assertNotFound();
        $this->post("/icons/{$name}/restore")->assertNotFound();

        // APP_ENV=local by mistake on a public server: visitors come from outside, or through a proxy.
        $this->asLocal();
        foreach ([['REMOTE_ADDR' => '203.0.113.7'], ['REMOTE_ADDR' => '127.0.0.1', 'HTTP_X_FORWARDED_FOR' => '203.0.113.7']] as $server) {
            $this->withServerVariables($server);
            $this->get('/icons')->assertInertia(fn (Assert $page) => $page->where('trash', null));
            $this->delete("/icons/{$name}")->assertNotFound();
            $this->post("/icons/{$name}/restore")->assertNotFound();
        }

        $this->assertSame($before, $this->files());
        $this->assertDatabaseHas('icons', ['name' => $name]);
    }

    public function test_a_shipped_icon_is_deleted_everywhere_and_comes_back_the_same(): void
    {
        $this->asLocal();
        $name = $this->firstWithStatus('approved');
        $files = $this->files();
        $rows = $this->rows();

        $this->deleteJson("/icons/{$name}")->assertOk();

        $this->assertFileDoesNotExist("{$this->dir}/artwork/outline/{$name}.svg");
        $this->assertArrayNotHasKey($name, $this->catalog());
        $this->assertStringNotContainsString("\"name\": \"{$name}\"", (string) file_get_contents("{$this->dir}/database/data/artwork.json"));
        $this->assertCount(count($rows) - 1, $this->rows());
        $this->get("/icons/{$name}")->assertNotFound();
        $this->get('/icons')->assertInertia(fn (Assert $page) => $page
            ->has('icons', count($rows) - 1)
            ->has('trash.deleted', 1)
            ->where('trash.deleted.0.name', $name)
            ->where('trash.deleted.0.status', 'approved')
        );

        $this->postJson("/icons/{$name}/restore")->assertOk();

        $this->assertSame($files, $this->files());
        $this->assertSame($rows, $this->rows());
        $this->get('/icons')->assertInertia(fn (Assert $page) => $page->has('trash.deleted', 0));
    }

    public function test_a_draft_is_deleted_and_comes_back_the_same(): void
    {
        $this->asLocal();
        $name = $this->firstWithStatus('draft');
        $files = $this->files();
        $shipped = Icon::count();

        $this->deleteJson("/icons/{$name}")->assertOk();

        $this->assertFileDoesNotExist("{$this->dir}/artwork/outline/{$name}.svg");
        $this->assertArrayNotHasKey($name, $this->catalog());
        $this->assertSame($shipped, Icon::count());

        $this->postJson("/icons/{$name}/restore")->assertOk();
        $this->assertSame($files, $this->files());
        $this->assertSame($shipped, Icon::count());
    }

    public function test_several_deletes_can_be_undone_in_any_order(): void
    {
        $this->asLocal();
        $files = $this->files();
        [$a, $b, $c] = array_slice($this->names, -3);

        foreach ([[[$a, $b, $c], [$a, $b, $c]], [[$a, $b, $c], [$c, $a, $b]], [[$c, $a, $b], [$b, $c, $a]], [[$b, $c, $a], [$a, $c, $b]]] as [$delete, $restore]) {
            foreach ($delete as $name) {
                $this->deleteJson("/icons/{$name}")->assertOk();
            }
            foreach ($restore as $name) {
                $this->postJson("/icons/{$name}/restore")->assertOk();
            }
            $this->assertSame($files, $this->files());
        }
    }

    public function test_only_known_icons_are_accepted(): void
    {
        $this->asLocal();
        $before = $this->files();

        $this->deleteJson('/icons/not-an-icon')->assertNotFound();
        $this->deleteJson('/icons/..%2Fcatalog')->assertNotFound();
        $this->deleteJson('/icons/catalog.json')->assertNotFound();
        $this->postJson("/icons/{$this->names[0]}/restore")->assertNotFound();

        $this->assertSame($before, $this->files());
    }

    public function test_an_old_icon_does_not_replace_a_new_one_with_its_name(): void
    {
        $this->asLocal();
        $name = $this->names[0];
        $this->deleteJson("/icons/{$name}")->assertOk();
        file_put_contents("{$this->dir}/artwork/outline/{$name}.svg", 'new drawing');

        $this->postJson("/icons/{$name}/restore")->assertConflict()->assertJsonStructure(['message']);

        $this->assertSame('new drawing', file_get_contents("{$this->dir}/artwork/outline/{$name}.svg"));
    }

    public function test_icons_the_site_uses_are_kept(): void
    {
        $this->asLocal();
        $before = $this->files();

        $this->deleteJson('/icons/close')->assertConflict()->assertJsonStructure(['message']);

        $this->assertSame($before, $this->files());
        $this->get('/icons')->assertInertia(fn (Assert $page) => $page->where('trash.locked', IconTrash::IN_USE));
    }

    public function test_the_list_of_used_icons_matches_the_code(): void
    {
        $names = array_keys($this->catalog());
        $byPascal = [];
        foreach ($names as $name) {
            $byPascal[str_replace(' ', '', ucwords(str_replace('-', ' ', $name)))] = $name;
        }

        $used = [];
        foreach (File::allFiles(resource_path('js')) as $file) {
            $code = $file->getContents();
            // <Haruicon name="bell">, { icon: 'bell' } and const X: IconName[] = ['bell', …]
            preg_match_all('/<Haruicon\s+name="([a-z0-9-]+)"/', $code, $tags);
            preg_match_all("/\\bicon: '([a-z0-9-]+)'/", $code, $icons);
            preg_match_all('/IconName\[\] = \[([^\]]*)\]/', $code, $lists);
            preg_match_all("/'([a-z0-9-]+)'/", implode(' ', $lists[1]), $listed);
            array_push($used, ...$tags[1], ...$icons[1], ...$listed[1]);
        }
        $docs = [base_path('README.md'), base_path('SITE.md'), ...array_map(fn ($f) => $f->getPathname(), [...File::allFiles(resource_path('js')), ...File::allFiles(base_path('packages/react/src'))])];
        foreach ($docs as $path) {
            if (basename($path) === 'components.ts') {
                continue; // Generated: every icon.
            }
            preg_match_all('/\b([A-Z][A-Za-z0-9]*)Icon\b/', (string) file_get_contents($path), $m);
            array_push($used, ...array_values(array_intersect_key($byPascal, array_flip($m[1]))));
        }
        $flutter = [base_path('README.md'), base_path('packages/flutter/README.md'), base_path('packages/flutter/example/lib/main.dart'), base_path('packages/flutter/test/haruicon_icon_test.dart')];
        foreach ($flutter as $path) {
            preg_match_all('/\bHaruicon\.([a-z][A-Za-z0-9]*)/', (string) file_get_contents($path), $m);
            array_push($used, ...array_values(array_intersect_key($byPascal, array_flip(array_map(ucfirst(...), $m[1])))));
        }

        $used = array_values(array_unique($used));
        sort($used);
        $this->assertSame($used, IconTrash::IN_USE);
    }
}
