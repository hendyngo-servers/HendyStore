<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once dirname(__DIR__) . '/config/bootstrap.php';

$failures = [];
$warnings = [];
echo "HENDY Store — XAMPP local preflight\n";
echo "PHP: " . PHP_VERSION . "\n";

if (PHP_VERSION_ID < 80400) {
    $failures[] = 'PHP 8.4 or newer is required by composer.json.';
}

foreach (['pdo_sqlite', 'sqlite3', 'fileinfo', 'mbstring', 'curl', 'openssl'] as $extension) {
    if (!extension_loaded($extension)) {
        $failures[] = 'Missing PHP extension: ' . $extension;
    }
}

try {
    if (!env_bool('HENDY_LOCAL_ISOLATED_MODE', false)) {
        $failures[] = 'Set HENDY_LOCAL_ISOLATED_MODE=true in the project .env file.';
    }
    if (strtolower((string)env_value('APP_ENV', 'development')) === 'production') {
        $failures[] = 'APP_ENV must be development for local XAMPP.';
    }
    if (env_value('DATABASE_URL') !== null || env_value('DB_DSN') !== null) {
        $failures[] = 'The local environment must not expose DATABASE_URL or DB_DSN.';
    }
    if (!in_array('sqlite', PDO::getAvailableDrivers(), true)) {
        $failures[] = 'PDO does not list the sqlite driver.';
    }

    if ($failures === []) {
        $db = store_db();
        $driver = (string)$db->getAttribute(PDO::ATTR_DRIVER_NAME);
        if ($driver !== 'sqlite') {
            $failures[] = 'Database driver is ' . $driver . ', expected sqlite.';
        } else {
            echo "Database: SQLite (isolated)\n";
        }

        $provider = object_storage_provider();
        if ($provider !== 'local') {
            $failures[] = 'Object storage provider is ' . $provider . ', expected local.';
        } elseif (!neon_storage_probe()) {
            $failures[] = 'Local object storage directory is not writable.';
        } else {
            echo "Object storage: local filesystem\n";
        }

        echo 'SQLite path: ' . (string)env_value('SQLITE_PATH', storage_root() . '/hendy-store.sqlite') . "\n";
        echo 'Object path: ' . (string)env_value('LOCAL_OBJECT_STORAGE_PATH', storage_root() . '/objects') . "\n";

        if (env_value('ADMIN_EMAIL') === null || env_value('ADMIN_PASSWORD') === null) {
            $warnings[] = 'Set a unique local ADMIN_EMAIL and ADMIN_PASSWORD, then run php bin/create-admin.php.';
        } else {
            echo "Local Admin bootstrap: configured\n";
        }
    }
} catch (Throwable $error) {
    $failures[] = 'Preflight failed: ' . $error->getMessage();
}

foreach ($warnings as $warning) echo "[WARN] " . $warning . "\n";
foreach ($failures as $failure) echo "[FAIL] " . $failure . "\n";

if ($failures !== []) {
    echo "\nSee docs/xampp-local-development.md for setup instructions.\n";
    exit(1);
}

echo "Preflight passed. This environment is isolated from Neon/PostgreSQL and R2/S3.\n";
