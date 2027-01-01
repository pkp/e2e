<?php
// The text __() returns for the four missing keys and for the keys fix.diff puts in their place
// (docs/issues/pkp-lib-14153-refused-actions-show-raw-codes.md). Reads only. From the app's root:
//   PKP_CONFIG_FILE=<the install's config> php <this file>
define('APP_ROOT', getcwd());
require APP_ROOT . '/tools/bootstrap.php';
new \PKP\cliTool\CommandLineTool([]);
$keys = [
    'api.403.forbidden' => [], 'api.403.unauthorized' => [], 'discussion.noAccessToAddMessage' => [],
    'api.400.missingRequiredParameter' => ['param' => 'jatsPublicVisibility'],
    'api.422.missingRequired' => ['param' => 'jatsPublicVisibility'],
    'manager.plugins.uploadDisabled' => [], 'manager.plugins.uploadPluginsDisabled' => [],
    'submission.task..dueInterval.4weeks' => [], 'submission.task.dueInterval.4weeks' => [],
];
foreach ($keys as $key => $params) {
    echo $key, ' => ', __($key, $params), "\n";
}
echo 'EditorialTaskDueInterval::P4W->label() => ', \PKP\editorialTask\enums\EditorialTaskDueInterval::P4W->label(), "\n";
