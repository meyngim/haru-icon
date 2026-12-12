<?php

namespace App\Models;

use Database\Factories\IconFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string $group
 * @property string $hint
 * @property string $gesture
 * @property string|null $loop
 * @property array{0: float, 1: float}|null $origin
 * @property string $d
 * @property array{0: float, 1: float} $dot
 * @property int $sort
 * @property bool $is_early_access
 * @property Carbon|null $released_at
 */
class Icon extends Model
{
    /** @use HasFactory<IconFactory> */
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'group',
        'hint',
        'gesture',
        'loop',
        'origin',
        'd',
        'dot',
        'sort',
        'is_early_access',
        'released_at',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'dot' => 'array',
            'origin' => 'array',
            'sort' => 'integer',
            'is_early_access' => 'bool',
            'released_at' => 'datetime',
        ];
    }

    /**
     * Icons in the order the library lists them.
     *
     * @param  Builder<Icon>  $query
     */
    public function scopeOrdered(Builder $query): void
    {
        $query->orderBy('sort')->orderBy('name');
    }
}
