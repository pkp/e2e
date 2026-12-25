<?php

// pkp-lib#13392: runs one of the two versions of the clean-up migration kept beside this file on the
// install named by PKP_CONFIG_FILE, as the upgrade would, on the files earlier deletes left behind.
//
//   cd <app root> && PKP_CONFIG_FILE=<config> php <this file> <migration|migration-pr-13580>

require(getcwd() . '/tools/bootstrap.php');
require_once(__DIR__ . '/' . basename($argv[1]) . '/I13392_RemoveFilesOfDeletedNotes.php');

// A migration only keeps the installer it is given, for its log.
$installer = (new ReflectionClass(\PKP\install\Installer::class))->newInstanceWithoutConstructor();
(new \PKP\migration\upgrade\v3_6_0\I13392_RemoveFilesOfDeletedNotes($installer, []))->up();
echo "migration run\n";
