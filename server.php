<?php

// Only used by "php artisan serve", which does not read public/.htaccess.
// Same rule as there: /games is a route, but public/games is also a real folder.
$path = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '');

if (preg_match('#^/games(/?|/[^/]+\.html)$#', $path)) {
    $_SERVER['SCRIPT_NAME'] = $_SERVER['PHP_SELF'] = '/index.php';
    $_SERVER['SCRIPT_FILENAME'] = getcwd().'/index.php';

    require_once getcwd().'/index.php';

    return;
}

return require __DIR__.'/vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php';
