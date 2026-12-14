<?php

namespace App\Http\Controllers;

use App\Services\IconCatalog;
use Inertia\Inertia;
use Inertia\Response;

class IconController extends Controller
{
    public function __construct(private readonly IconCatalog $catalog) {}

    public function index(): Response
    {
        return Inertia::render('Icons/Index', [
            'icons' => $this->catalog->all(),
            // Local review only: icons not approved yet, shown when "Show drafts" is on.
            'drafts' => app()->environment('local') ? $this->catalog->drafts() : null,
        ]);
    }

    public function show(string $name): Response
    {
        $found = $this->catalog->find($name);

        abort_if($found === null, 404);

        return Inertia::render('Icons/Show', $found);
    }
}
