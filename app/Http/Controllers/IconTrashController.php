<?php

namespace App\Http\Controllers;

use App\Services\IconTrash;
use Illuminate\Http\JsonResponse;
use RuntimeException;

/** The delete and undo buttons on /icons. Own machine only: see the routes file. */
class IconTrashController extends Controller
{
    public function __construct(private readonly IconTrash $trash) {}

    public function destroy(string $name): JsonResponse
    {
        abort_unless($this->trash->has($name), 404, "There is no icon called \"{$name}\".");

        return $this->answer(fn () => $this->trash->delete($name));
    }

    public function restore(string $name): JsonResponse
    {
        abort_unless($this->trash->isDeleted($name), 404, "\"{$name}\" is not in the deleted icons.");

        return $this->answer(fn () => $this->trash->restore($name));
    }

    /** Runs the change, and sends its reason back when it can't be done. */
    private function answer(callable $change): JsonResponse
    {
        try {
            $change();
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 409);
        }

        return response()->json(['ok' => true]);
    }
}
