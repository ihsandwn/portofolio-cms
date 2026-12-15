<!DOCTYPE html>
<html data-template="{{ config('app.template_type') }}" lang="{{ app()->getLocale() }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>{{ __('Account') }} · Ichsan Dwi Nugraha</title>
    <link rel="icon" type="image/svg+xml" href="{{ asset('editorial/mark-'.config('app.template_type').'.svg') }}">
    @vite(['resources/css/app.css','resources/js/app.js'])
</head>
<body class="account">
    <livewire:layout.navigation />
    <main class="settings-page">
        {{ $header ?? '' }}
        {{ $slot }}
    </main>
</body>
</html>
