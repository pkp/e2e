<?php
// Read-only helper of k6.js beside this file, part `out` (OJS, OPS): prints the Crossref file the agency plugin builds for one
// work, its schema check off, since "Export DOIs" on a test install stops at fetching that schema (harness.md, `[proxy]`).
// Writes nothing. Usage: PKP_CONFIG_FILE=<fleet config> php crossref-xml.php <contextPath> <submissionId>, from the app's root.
$root = getcwd();
define('INDEX_FILE_LOCATION', $root . '/index.php');
require $root . '/lib/pkp/classes/cliTool/CommandLineTool.php';

use APP\core\Application;
use APP\facades\Repo;
use PKP\plugins\PluginRegistry;

class CrossrefXmlRead extends \PKP\cliTool\CommandLineTool
{
    public function execute()
    {
        [$path, $id] = $this->argv;
        $context = Application::getContextDAO()->getByPath($path);
        PluginRegistry::loadCategory('generic', true, $context->getId());
        PluginRegistry::loadCategory('importexport', true, $context->getId());
        $agency = $context->getConfiguredDoiAgency();
        $m = new \ReflectionMethod($agency, '_getExportPlugin');
        $m->setAccessible(true);
        $plugin = $m->invoke($agency);
        $errors = [];
        echo $plugin->exportXML([Repo::submission()->get((int) $id)], $plugin->getSubmissionFilter(), $context, true, $errors);
    }
}

$tool = new CrossrefXmlRead($argv);
$tool->execute();
