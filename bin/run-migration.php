<?php

/**
 * @file bin/run-migration.php
 *
 * Run one migration's up(), or its down(), on an install that is already at
 * its version, where `tools/upgrade.php` skips it (harness.md "Trying a fix"):
 *
 *   PKP_CONFIG_FILE=<the install's config> php bin/run-migration.php <app root> '<class>' [down]
 */

[, $root, $class, $method] = $argv + [null, null, null, 'up'];
$root = realpath((string) $root);
$config = realpath((string) getenv('PKP_CONFIG_FILE'));
if (!$root || !$class || !in_array($method, ['up', 'down'], true) || !$config) {
    fwrite(STDERR, "usage: PKP_CONFIG_FILE=<config> php bin/run-migration.php <app root> '<class>' [down]\n");
    exit(2);
}
putenv("PKP_CONFIG_FILE={$config}"); // absolute: the tools change to the app root
require "{$root}/tools/bootstrap.php";

$tool = new class ([__FILE__, $class, $method]) extends \PKP\cliTool\CommandLineTool {
    public function execute(): void
    {
        [$class, $method] = $this->argv;
        // A migration only keeps the installer it is given, for its log. Its
        // constructor would load every plugin, which needs a web request.
        $installer = (new ReflectionClass(\PKP\install\Installer::class))->newInstanceWithoutConstructor();
        (new $class($installer, []))->{$method}();
        echo "{$class}::{$method}() ran\n";
    }
};
$tool->execute();
