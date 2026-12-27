<?php

namespace App\Http\Controllers;

use App\Services\Contest\Contest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** The AI icon contest. Local only: see the routes file. */
class ContestController extends Controller
{
    public function __construct(private readonly Contest $contest) {}

    public function index(Request $request): Response
    {
        return Inertia::render('Contest/Index', [
            ...$this->contest->data(),
            // What the last pasted answer gave: saved, replaced, missing, unknown or invalid names.
            'result' => $request->session()->get('contest.result'),
        ]);
    }

    public function answer(Request $request, string $entrant): RedirectResponse
    {
        abort_unless($this->contest->hasEntrant($entrant), 404);

        $data = $request->validate([
            'text' => ['required', 'string', 'max:2000000'],
            'replace' => ['boolean'],
        ]);

        $result = $this->contest->addAnswer($entrant, $data['text'], (bool) ($data['replace'] ?? false));

        return back()->with('contest.result', $result);
    }

    public function removeEntry(string $entrant, string $icon): RedirectResponse
    {
        abort_unless($this->contest->hasEntrant($entrant) && $this->contest->hasIcon($icon), 404);

        $this->contest->removeEntry($entrant, $icon);

        return back();
    }

    public function stars(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'entrant' => ['required', 'string'],
            'icon' => ['required', 'string'],
            'stars' => ['required', 'integer', 'between:0,5'],
        ]);
        abort_unless($this->contest->hasEntrant($data['entrant']) && $this->contest->hasIcon($data['icon']), 404);

        $this->contest->setStars($data['entrant'], $data['icon'], $data['stars']);

        return back();
    }

    public function best(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'icon' => ['required', 'string'],
            'entrant' => ['nullable', 'string'],
        ]);
        abort_unless($this->contest->hasIcon($data['icon']), 404);
        abort_unless($data['entrant'] === null || $this->contest->hasEntrant($data['entrant']), 404);

        $this->contest->setBest($data['icon'], $data['entrant']);

        return back();
    }

    public function addEntrant(Request $request): RedirectResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:80']]);

        $this->contest->addEntrant($data['name']);

        return back();
    }

    public function renameEntrant(Request $request, string $entrant): RedirectResponse
    {
        abort_unless($this->contest->hasEntrant($entrant), 404);
        $data = $request->validate(['name' => ['required', 'string', 'max:80']]);

        $this->contest->renameEntrant($entrant, $data['name']);

        return back();
    }

    public function removeEntrant(string $entrant): RedirectResponse
    {
        abort_unless($this->contest->hasEntrant($entrant), 404);

        $this->contest->removeEntrant($entrant);

        return back();
    }
}
