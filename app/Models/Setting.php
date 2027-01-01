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
        'wni-simulator' => '/wni-simulator/',
    ];

    public static function routeEnabled(string $name): bool
    {
        $setting = static::where('key', "route_{$name}")->first();
        $enabled = $setting?->value['enabled'] ?? null;

        return $name === 'wni-simulator' ? $enabled === true : (bool) ($enabled ?? true);
    }

    public static function setRouteEnabled(string $name, bool $enabled): void
    {
        static::updateOrCreate(
            ['key' => "route_{$name}"],
            ['value' => ['enabled' => $enabled], 'type' => 'boolean', 'group' => 'routes']
        );
    }

    /**
     * Saweria username for the donate button on the games pages: the one saved by an admin,
     * else the one in config/services.php. Null when an admin has cleared it.
     */
    public static function saweriaUsername(): ?string
    {
        $saved = static::where('key', 'saweria')->first();

        return static::parseSaweria((string) ($saved ? $saved->value['username'] ?? '' : config('services.saweria.username')));
    }

    /** Only ever a saweria.co address: the username is checked again here, not just when it is saved. */
    public static function saweriaUrl(): ?string
    {
        $username = static::saweriaUsername();

        return $username === null ? null : "https://saweria.co/{$username}";
    }

    /** An empty username hides the donate button. */
    public static function setSaweriaUsername(?string $username): void
    {
        static::updateOrCreate(
            ['key' => 'saweria'],
            ['value' => ['username' => (string) $username], 'type' => 'text', 'group' => 'donation']
        );
    }

    /** Takes a username or a pasted saweria.co link. Null when it is neither. */
    public static function parseSaweria(string $input): ?string
    {
        $username = preg_replace('#^(https?://)?(www\.)?saweria\.co/#i', '', trim($input));
        $username = rtrim(ltrim($username, '@'), '/');

        return preg_match('/\A[A-Za-z0-9_][A-Za-z0-9_.-]{0,49}\z/', $username) ? $username : null;
    }
}
