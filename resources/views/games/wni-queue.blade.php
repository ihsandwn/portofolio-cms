@php($locale = $locale ?? app()->getLocale())
<!doctype html>
<html lang="{{ str_replace('_', '-', $locale) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>WNI Simulator</title>
    <style>
        :root { color-scheme: light dark; font-family: system-ui, sans-serif; }
        body { margin: 0; }
        main { max-width: 36rem; margin: 12vh auto; padding: 0 1.25rem; }
        h1 { font-size: clamp(2rem, 7vw, 3rem); margin: 0 0 1.25rem; }
        p { line-height: 1.6; }
        [role="status"] { font-weight: 600; }
    </style>
    <script defer src="{{ $clientUrl }}" data-wni-mode="waiting"></script>
</head>
<body>
    <main>
        <h1>WNI Simulator</h1>
        <p role="status" data-wni-status
            data-position="{{ __('Queue position :position', ['position' => '{position}'], $locale) }}"
            data-opening="{{ __('Your turn has arrived. Opening the game…', [], $locale) }}"
            data-retrying="{{ __('Connection interrupted. Retrying automatically…', [], $locale) }}"
            data-cookies="{{ __('Allow cookies and reload this page to join the queue.', [], $locale) }}">
            {{ __('Checking for an available slot…', [], $locale) }}
        </p>
        <p>{{ __('Keep this page open. The game opens automatically when your turn comes.', [], $locale) }}</p>
        <noscript><p>{{ __('Enable JavaScript to join the queue.', [], $locale) }}</p></noscript>
        <p><a href="{{ route('games.index') }}">{{ __('Back to Games', [], $locale) }}</a></p>
    </main>
</body>
</html>
