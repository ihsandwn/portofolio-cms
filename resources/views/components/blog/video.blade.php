@props(['url'])
@php
    $embed = null;
    $host = strtolower((string) parse_url($url, PHP_URL_HOST));
    $path = trim((string) parse_url($url, PHP_URL_PATH), '/');
    if (in_array($host, ['youtube.com','www.youtube.com','m.youtube.com','youtu.be','www.youtube-nocookie.com'], true)) {
        parse_str((string) parse_url($url, PHP_URL_QUERY), $query);
        $id = $path === 'watch' ? ($query['v'] ?? '') : basename($path);
        if (is_string($id) && preg_match('/^[a-zA-Z0-9_-]{1,64}$/D', $id)) {
            $embed = 'https://www.youtube.com/embed/'.$id;
        }
    } elseif (in_array($host, ['vimeo.com','www.vimeo.com','player.vimeo.com'], true) && ctype_digit(basename($path))) {
        $embed = 'https://player.vimeo.com/video/'.basename($path);
    }
@endphp
@if($embed)
    <iframe class="article-video" loading="lazy" title="{{ __('Article video') }}" src="{{ $embed }}"
            referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>
@endif
