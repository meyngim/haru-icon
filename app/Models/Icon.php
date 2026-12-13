<?php

namespace App\Models;

use Database\Factories\IconFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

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
 * @property string|null $part What the dot stands for, drawn in every style except dot
 * @property string|null $track A faint guide behind the line, drawn in every style
 * @property string|null $area Solid region for the filled, duotone and glass styles
 * @property string|null $inner Lines the filled style cuts out of the area
 * @property string|null $cross Lines the filled style draws with a gap where they cross the area
 * @property int $sort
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
        'part',
        'track',
        'area',
        'inner',
        'cross',
        'sort',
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
