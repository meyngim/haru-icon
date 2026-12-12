<?php

use App\Http\Controllers\HomeController;
use App\Http\Controllers\IconController;
use App\Http\Controllers\PricingController;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->name('home');

Route::get('/icons', [IconController::class, 'index'])->name('icons.index');
Route::get('/icons/{name}', [IconController::class, 'show'])
    ->where('name', '[a-z0-9-]+')
    ->name('icons.show');

Route::get('/pricing', PricingController::class)->name('pricing');
