<?php

/**
 * Issue report docs/issues/pkp-lib-5887-recommend-by-author-slow-article-pages.md, the fix trial: runs
 * the upgrade step that fix.diff adds on the install named by PKP_CONFIG_FILE, whose schema the
 * dataset dump holds already (an install at 3.6.0.0 is never upgraded to 3.6.0.0). From the app root,
 * with the fix applied:
 *   PKP_CONFIG_FILE=$PWD/config.test.ds2.inc.php php <this file>
 */

chdir($_SERVER['PWD']);
define('INDEX_FILE_LOCATION', $_SERVER['PWD'] . '/index.php');
require_once($_SERVER['PWD'] . '/lib/pkp/includes/bootstrap.php');

$migration = new \PKP\migration\upgrade\v3_6_0\I5887_AddAuthorSettingsNameValueIndex();
foreach (['first', 'second'] as $run) { // the second run must find the index and do nothing
    $from = microtime(true);
    $migration->up();
    printf("%s run: %.2f s\n", $run, microtime(true) - $from);
}
echo implode("\n", array_column(\Illuminate\Support\Facades\Schema::getIndexes('author_settings'), 'name')), "\n";
