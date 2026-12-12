<?php

use App\Http\Controllers\HomeController;
use App\Http\Controllers\IconController;
use App\Http\Controllers\PricingController;
use App\Http\Controllers\StudioController;
use App\Http\Middleware\LocalOnly;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->name('home');

Route::get('/icons', [IconController::class, 'index'])->name('icons.index');
Route::get('/icons/{name}', [IconController::class, 'show'])
    ->where('name', '[a-z0-9-]+')
    ->name('icons.show');

Route::get('/pricing', PricingController::class)->name('pricing');

// Artwork review. Only on a developer's machine (APP_ENV=local): it rewrites files in the repo.
Route::middleware(LocalOnly::class)->prefix('studio')->group(function () {
    Route::get('/', [StudioController::class, 'index'])->name('studio');
    Route::post('/{name}', [StudioController::class, 'update'])
        ->where('name', '[a-z0-9-]+')
        ->name('studio.review');
});
