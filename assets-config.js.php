<?php
declare(strict_types=1);
require_once __DIR__ . '/config/bootstrap.php';
header('Content-Type: application/javascript; charset=utf-8');
header('Cache-Control: public, max-age=300');
header('X-Content-Type-Options: nosniff');
$payload = [
    'staticBase' => cdn_base_url('STATIC_ASSET_BASE_URL'),
    'imageBase' => cdn_base_url('IMAGE_CDN_BASE_URL'),
];
echo 'window.HENDY_ASSETS = ' . json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) . ';';
