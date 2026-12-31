<?php

// Server lokal yang meniru public/.htaccess: php -S 127.0.0.1:8123 -t public tools/server-lokal.php
// Tanpa ini /games berujung 404, juga di "php artisan serve", karena public/games adalah folder sungguhan.
// Hanya untuk mencoba di komputer sendiri.
$uri = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/');

if (! preg_match('#^/games(/?|/[^/]+\.html)$#', $uri) && is_file($_SERVER['DOCUMENT_ROOT'].$uri)) {
    return false;
}

$_SERVER['SCRIPT_NAME'] = '/index.php';
$_SERVER['SCRIPT_FILENAME'] = $_SERVER['DOCUMENT_ROOT'].'/index.php';

require $_SERVER['SCRIPT_FILENAME'];
