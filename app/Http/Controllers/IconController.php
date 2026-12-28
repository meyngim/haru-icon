<?php

namespace App\Http\Controllers;

use App\Http\Middleware\OwnMachineOnly;
use App\Services\IconCatalog;
use App\Services\IconTrash;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class IconController extends Controller
{
    public function __construct(private readonly IconCatalog $catalog) {}

    public function index(Request $request, IconTrash $trash): Response
    {
        return Inertia::render('Icons/Index', [
            'icons' => $this->catalog->all(),
            // Local review only: icons not approved yet, shown when "Show drafts" is on.
            'drafts' => app()->environment('local') ? $this->catalog->drafts() : null,
            // The delete buttons: icons deleted so far, and the ones the site needs. Null hides them.
            'trash' => OwnMachineOnly::allows($request) ? [
                'deleted' => array_map($this->catalog->presentArtwork(...), $trash->deleted()),
                'locked' => IconTrash::IN_USE,
            ] : null,
        ]);
    }

    public function show(string $name): Response
    {
        $found = $this->catalog->find($name);

        abort_if($found === null, 404);

        return Inertia::render('Icons/Show', $found);
    }
}
