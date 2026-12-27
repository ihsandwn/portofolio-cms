<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Casts\Translatable;

class Setting extends Model
{
    use HasFactory;

    protected $fillable = ['key', 'value', 'type', 'group'];

    protected $casts = [
        'value' => Translatable::class,
    ];

    /** Parts of the site an admin can switch off, as name => path. */
    public const TOGGLEABLE_ROUTES = [
        'games' => '/games',
    ];

    /** Enabled unless an admin has explicitly switched it off. */
    public static function routeEnabled(string $name): bool
    {
        $setting = static::where('key', "route_{$name}")->first();

        return (bool) ($setting?->value['enabled'] ?? true);
    }

    public static function setRouteEnabled(string $name, bool $enabled): void
    {
        static::updateOrCreate(
            ['key' => "route_{$name}"],
            ['value' => ['enabled' => $enabled], 'type' => 'boolean', 'group' => 'routes']
        );
    }
}
