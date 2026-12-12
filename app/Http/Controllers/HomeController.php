<?php

namespace App\Http\Controllers;

use App\Models\Icon;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function __invoke(): Response
    {
        return Inertia::render('Home', [
            'iconCount' => Icon::query()->count(),
        ]);
    }
}
