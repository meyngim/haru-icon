<?php

namespace App\Http\Controllers;

use App\Services\IconCatalog;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function __invoke(IconCatalog $catalog): Response
    {
        return Inertia::render('Home', [
            'icons' => $catalog->all(),
        ]);
    }
}
