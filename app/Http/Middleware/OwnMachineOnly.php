<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\IpUtils;
use Symfony\Component\HttpFoundation\Response;

/**
 * Actions that change the artwork files. They need APP_ENV=local and a browser on the same machine,
 * so a public server with a wrong APP_ENV still refuses its visitors. Everywhere else they are a 404.
 */
class OwnMachineOnly
{
    public static function allows(Request $request): bool
    {
        // Behind a proxy every visitor comes from 127.0.0.1, so a forwarded request never counts.
        return app()->isLocal()
            && IpUtils::checkIp((string) $request->server('REMOTE_ADDR'), ['127.0.0.0/8', '::1'])
            && ! $request->headers->has('X-Forwarded-For')
            && ! $request->headers->has('Forwarded');
    }

    public function handle(Request $request, Closure $next): Response
    {
        abort_unless(self::allows($request), 404);

        return $next($request);
    }
}
