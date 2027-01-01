<?php

return [
    // Store only the published browser build here, outside the public document root.
    'path' => storage_path('app/private/wni-simulator'),

    'active_limit' => max(1, (int) env('WNI_ACTIVE_LIMIT', 70)),

    // Expiry in seconds since the last heartbeat or waiting-room poll.
    'active_ttl' => 90,
    'waiting_ttl' => 120,
];
