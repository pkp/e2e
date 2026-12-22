<?php
/**
 * @file shared/playwright/router.php
 *
 * The router script of the suite's `php -S` worker servers (php-server.js
 * `requestLog`). `php -S` runs it in front of every request, in the same
 * PHP request as the app; the app's own requests are left to it untouched
 * (`return false`). It does three things.
 *
 * 1. Shipped assets with a lifetime. `php -S` answers a static file with no
 *    Last-Modified, ETag or Cache-Control, so Chromium could keep nothing:
 *    every page load fetched the 7.8 MB `js/build.js` and its companions
 *    again and compiled them from scratch, where a browser on a real web
 *    server reuses both. Only the folders a release ships its assets in are
 *    answered here; uploads (`public/`) and the other plugins' folders,
 *    which tests write while a server runs, are not. A browser context, and
 *    with it its cache, lives no longer than its test.
 *
 * 2. The request log: `request-begin.php` for a request PHP will run.
 *
 * 3. One round trip per query on PostgreSQL. PDO prepares, executes and
 *    deallocates every statement, three trips each, and an editorial list
 *    runs some thousand statements. The app keeps one connection per server
 *    process (`persistent = On`, make-test-config.js), so the attribute set
 *    on it after the first request holds for the process's life. The
 *    parameters are still bound by the server, not by PDO (emulated
 *    prepares, which the app does not run under).
 *
 * Measured on CI, the same tests alternating on one machine (2026-12-22):
 * 1 takes 10% off the summed test time and 3 another 10%.
 * docs/reports/2026-12-22-suite-performance-round3.md.
 */
return (static function (): bool {
    $path = rawurldecode((string) parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH));
    $file = $_SERVER['DOCUMENT_ROOT'] . $path;
    $shipped = '#^/(js|styles|lib/pkp/(js|styles|lib/vendor)|templates/images|plugins/generic/tinymce|plugins/themes/default)/.+\.(js|css|woff2|png|svg)$#';
    if (preg_match($shipped, $path, $match) && !str_contains($path, '..') && is_file($file)) {
        header('Content-Type: ' . [
            'js' => 'application/javascript',
            'css' => 'text/css; charset=UTF-8',
            'woff2' => 'font/woff2',
            'png' => 'image/png',
            'svg' => 'image/svg+xml',
        ][end($match)]);
        header('Content-Length: ' . filesize($file));
        header('Cache-Control: public, max-age=3600');
        header_remove('X-Powered-By');
        readfile($file);
        return true;
    }
    if (is_file($file) && !str_ends_with($path, '.php')) {
        return false; // any other static file: php -S sends it
    }
    require __DIR__ . '/request-begin.php';
    register_shutdown_function(static function (): void {
        // No class is loaded for this: a request that never got to the
        // database, or an install not there yet, is left alone.
        if (!class_exists(\Illuminate\Support\Facades\DB::class, false)) {
            return;
        }
        try {
            $pdo = \Illuminate\Support\Facades\DB::connection()->getRawPdo();
            if ($pdo instanceof \PDO && $pdo->getAttribute(\PDO::ATTR_DRIVER_NAME) === 'pgsql') {
                $pdo->setAttribute(\PDO::PGSQL_ATTR_DISABLE_PREPARES, true);
            }
        } catch (\Throwable) {
            // the app failed before it had a database; the next request sets it
        }
    });
    return false;
})();
