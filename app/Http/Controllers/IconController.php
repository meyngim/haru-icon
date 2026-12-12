<?php

namespace App\Http\Controllers;

use App\Services\IconCatalog;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class IconController extends Controller
{
    public function __construct(private readonly IconCatalog $catalog)
    {
    }

    public function index(Request $request): Response
    {
        return Inertia::render('Icons/Index', [
            'icons' => $this->catalog->all($request->user()),
        ]);
    }

    public function show(Request $request, string $name): Response
    {
        $found = $this->catalog->find($name, $request->user());

        abort_if($found === null, 404);

        return Inertia::render('Icons/Show', $found);
    }
}
