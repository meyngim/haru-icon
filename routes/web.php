<?php

use App\Http\Controllers\ContestController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\IconController;
use App\Http\Middleware\LocalOnly;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->name('home');

Route::get('/icons', [IconController::class, 'index'])->name('icons.index');
Route::get('/icons/{name}', [IconController::class, 'show'])
    ->where('name', '[a-z0-9-]+')
    ->name('icons.show');

// AI icon contest: several models draw the same 30 icons, judged side by side. Only on a
// developer's machine (APP_ENV=local): it writes files under artwork/contest.
Route::middleware(LocalOnly::class)->prefix('contest')->name('contest.')->group(function () {
    $entrant = '[a-z0-9-]+';
    Route::get('/', [ContestController::class, 'index'])->name('index');
    Route::post('/stars', [ContestController::class, 'stars'])->name('stars');
    Route::post('/best', [ContestController::class, 'best'])->name('best');
    Route::post('/entrants', [ContestController::class, 'addEntrant'])->name('entrants.store');
    Route::put('/entrants/{entrant}', [ContestController::class, 'renameEntrant'])->where('entrant', $entrant)->name('entrants.update');
    Route::delete('/entrants/{entrant}', [ContestController::class, 'removeEntrant'])->where('entrant', $entrant)->name('entrants.destroy');
    Route::post('/entrants/{entrant}/answer', [ContestController::class, 'answer'])->where('entrant', $entrant)->name('answer');
    Route::delete('/entrants/{entrant}/icons/{icon}', [ContestController::class, 'removeEntry'])->where(['entrant' => $entrant, 'icon' => $entrant])->name('entries.destroy');
});
