<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AccountController extends Controller
{
    public function __invoke(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        return Inertia::render('Account', [
            'account' => [
                'name' => $user->name,
                'email' => $user->email,
                'plan' => $user->plan,
                'earlyAccess' => $user->hasEarlyAccess(),
                'memberSince' => $user->created_at?->toDateString(),
            ],
        ]);
    }
}
