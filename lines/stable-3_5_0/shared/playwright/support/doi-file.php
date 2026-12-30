<?php

/**
 * @file shared/playwright/support/doi-file.php
 *
 * The command-line half of doi-file.js: prints the registration file the DOIs
 * page's "Export DOIs" would download for the named works of a context whose
 * registration agency is Crossref, with the check against the agency's format
 * off. It walks PKPDoiController::exportSubmissions() and the plugin's
 * exportSubmissions() up to exportXML(), and stops before the temporary file
 * the download is served from, so nothing is stored.
 *
 *   PKP_CONFIG_FILE=<test config> php doi-file.php <app root> <host:port> <context path> <submission id>…
 *
 * The file on stdout; or, with exit code 1, the reason on stderr.
 */

[, $root, $host, $contextPath] = $argv;
$submissionIds = array_map('intval', array_slice($argv, 4));

// The addresses in the file are built from the request: the context's own
// page on the server the test drives, as the button's request has them.
$_SERVER['HTTP_HOST'] = $host;
$_SERVER['SCRIPT_NAME'] = '/index.php';
$_SERVER['PATH_INFO'] = "/{$contextPath}/dois";

ob_start(); // a PHP notice is no part of the file
define('INDEX_FILE_LOCATION', $root . '/index.php');
chdir($root);
require $root . '/lib/pkp/classes/cliTool/CommandLineTool.php';

use APP\core\Application;
use APP\facades\Repo;
use APP\submission\Submission;
use PKP\cliTool\CommandLineTool;
use PKP\plugins\PluginRegistry;

class DoiFileTool extends CommandLineTool
{
    public function file(string $contextPath, array $submissionIds): string
    {
        $context = Application::getContextDAO()->getByPath($contextPath);
        PluginRegistry::loadCategory('generic', true, $context->getId());

        $agency = $context->getConfiguredDoiAgency();
        if (!$agency) {
            throw new Exception("\"{$contextPath}\" has no registration agency");
        }
        if ($agency->getName() !== 'crossrefplugin') {
            throw new Exception("the agency of \"{$contextPath}\" is {$agency->getName()}, not crossrefplugin");
        }
        if (!$agency->isPluginConfigured($context)) {
            throw new Exception("Crossref is not configured on \"{$contextPath}\": its DOIs page has no \"Export DOIs\"");
        }

        $published = Repo::submission()
            ->getCollector()
            ->filterByContextIds([$context->getId()])
            ->filterByStatus([Submission::STATUS_PUBLISHED])
            ->getIds()
            ->toArray();
        if ($missing = array_diff($submissionIds, $published)) {
            throw new Exception("no published work " . implode(', ', $missing) . " in \"{$contextPath}\"");
        }
        $submissions = array_map(fn (int $id) => Repo::submission()->get($id), $submissionIds);

        $exportPlugin = (new ReflectionMethod($agency, '_getExportPlugin'))->invoke($agency);
        libxml_clear_errors();
        $errors = [];
        $xml = $exportPlugin->exportXML($submissions, $exportPlugin->getSubmissionFilter(), $context, true, $errors);
        if ($errors) { // the button answers with its "Error" window
            throw new Exception('the export failed: ' . implode('; ', array_map(fn ($error) => trim($error->message), $errors)));
        }
        return $xml;
    }
}

try {
    // Asked before the tool starts: its plugins look the request's context up.
    if (!Application::getContextDAO()->getByPath($contextPath)) {
        throw new Exception("no context \"{$contextPath}\"");
    }
    $xml = (new DoiFileTool([$argv[0]]))->file($contextPath, $submissionIds);
} catch (Throwable $e) {
    $printed = trim((string) ob_get_clean());
    fwrite(STDERR, $e->getMessage() . ($e::class === 'Exception' ? '' : "\n{$e}") . ($printed === '' ? '' : "\n{$printed}") . "\n");
    exit(1);
}
ob_end_clean();
echo $xml;
