<?php

namespace App\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use LogicException;

class WniQueue
{
    /** @return array{state: 'active'|'waiting', position: int|null} */
    public function admit(string $ticket): array
    {
        return DB::transaction(function () use ($ticket) {
            // Take the write lock before reading, including on SQLite's deferred transactions.
            if (DB::table('wni_queue_lock')->where('id', 1)->increment('version') !== 1) {
                throw new LogicException('The WNI queue lock row is missing.');
            }

            $now = now()->timestamp;
            $ticketHash = hash('sha256', $ticket);
            $tickets = DB::table('wni_queue_tickets');
            $waiting = (clone $tickets)->where('is_active', false);

            (clone $tickets)->where('expires_at', '<=', $now)->delete();

            $entry = (clone $tickets)->where('ticket_hash', $ticketHash)->first(['id', 'is_active']);

            if ($entry?->is_active) {
                return ['state' => 'active', 'position' => null];
            }

            $active = (clone $tickets)->where('is_active', true)->count();
            $available = config()->integer('wni-simulator.active_limit') - $active;
            $activeExpiry = $now + config()->integer('wni-simulator.active_ttl');

            // Take a free slot directly when there is no earlier ticket to serve.
            if ($available > 0 && $entry === null && ! (clone $waiting)->exists()) {
                (clone $tickets)->insert([
                    'ticket_hash' => $ticketHash,
                    'is_active' => true,
                    'expires_at' => $activeExpiry,
                ]);

                return ['state' => 'active', 'position' => null];
            }

            $waitingExpiry = $now + config()->integer('wni-simulator.waiting_ttl');

            if ($entry === null) {
                $entryId = (clone $tickets)->insertGetId([
                    'ticket_hash' => $ticketHash,
                    'expires_at' => $waitingExpiry,
                ]);
            } else {
                $entryId = $entry->id;
                (clone $waiting)->where('id', $entryId)->update(['expires_at' => $waitingExpiry]);
            }

            if ($available > 0) {
                $admitted = (clone $waiting)->orderBy('id')->limit($available)->pluck('id');
                (clone $waiting)->whereIn('id', $admitted)->update([
                    'is_active' => true,
                    'expires_at' => $activeExpiry,
                ]);

                if ($admitted->contains($entryId)) {
                    return ['state' => 'active', 'position' => null];
                }
            }

            return ['state' => 'waiting', 'position' => $waiting->where('id', '<=', $entryId)->count()];
        }, attempts: 3);
    }

    public function heartbeat(string $ticket): bool
    {
        $now = now()->timestamp;
        $expiresAt = $now + config()->integer('wni-simulator.active_ttl');
        $active = $this->activeTicket($ticket, $now);

        return (clone $active)->where('expires_at', '<', $expiresAt)->update(['expires_at' => $expiresAt]) === 1
            || $active->exists();
    }

    public function activeUntil(string $ticket): ?int
    {
        $expiresAt = $this->activeTicket($ticket, now()->timestamp)->value('expires_at');

        return $expiresAt === null ? null : (int) $expiresAt;
    }

    private function activeTicket(string $ticket, int $now): Builder
    {
        return DB::table('wni_queue_tickets')
            ->where('ticket_hash', hash('sha256', $ticket))
            ->where('is_active', true)
            ->where('expires_at', '>', $now);
    }
}
