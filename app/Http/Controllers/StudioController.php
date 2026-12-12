<?php

namespace App\Http\Controllers;

use App\Services\ArtworkStudio;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

/** Artwork review. Local only: see the routes file. */
class StudioController extends Controller
{
    public function __construct(private readonly ArtworkStudio $studio) {}

    public function index(): Response
    {
        return Inertia::render('Studio/Index', $this->studio->data());
    }

    public function update(Request $request, string $name): RedirectResponse
    {
        abort_unless($this->studio->has($name), 404);

        $data = $request->validate([
            'status' => ['required', Rule::in(ArtworkStudio::STATUSES)],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $this->studio->review($name, $data['status'], $data['note'] ?? null);
        } catch (RuntimeException $e) {
            return back()->withErrors(['review' => $e->getMessage()]);
        }

        return back();
    }
}
