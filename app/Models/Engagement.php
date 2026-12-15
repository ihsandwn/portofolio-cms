<?php

namespace App\Models;

use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

final class Engagement
{
    public static function count(string $event, string $tool): void
    {
        try {
            DB::table('engagement_counts')->upsert([
                'day' => today()->toDateString(), 'event' => $event, 'tool' => $tool, 'total' => 1,
            ], ['day', 'event', 'tool'], ['total' => DB::raw('engagement_counts.total + 1')]);
        } catch (QueryException) {
            // Metrics must never block a one-time access exchange.
            Log::warning('Engagement counter unavailable');
        }
    }
}
