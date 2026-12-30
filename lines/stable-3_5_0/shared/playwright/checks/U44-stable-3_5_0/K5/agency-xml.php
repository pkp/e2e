<?php
// Read-only helper of k5.js (part `exp`): prints the XML that DataCite's or Crossref's export plugin builds for one
// published work, with the schema check off. "Export DOIs" cannot finish on a test install (the schema's address is
// behind the dead [proxy], docs/process/harness.md), so the file's content is read here. Writes nothing.
// Usage: PKP_CONFIG_FILE=<config.test.inc.php> php agency-xml.php <app root> <contextPath> <CrossrefExportPlugin|DataciteExportPlugin> <submissionId>
$root = $argv[1];
define('INDEX_FILE_LOCATION', $root . '/index.php');
chdir($root);
require $root . '/lib/pkp/classes/cliTool/CommandLineTool.php';

use APP\core\Application;
use APP\facades\Repo;
use PKP\plugins\PluginRegistry;

class AgencyXmlRead extends \PKP\cliTool\CommandLineTool
{
    public function execute()
    {
        [$path, $name, $id] = $this->argv;
        $context = Application::getContextDAO()->getByPath($path);
        PluginRegistry::loadCategory('generic', true, $context->getId());
        PluginRegistry::loadCategory('importexport', true, $context->getId());
        $plugin = PluginRegistry::getPlugin('importexport', $name);
        $submission = Repo::submission()->get((int) $id);
        $errors = [];
        $objects = $name === 'DataciteExportPlugin' ? $submission : [$submission];
        echo $plugin->exportXML($objects, $plugin->getSubmissionFilter(), $context, true, $errors);
    }
}

$tool = new AgencyXmlRead(array_merge([$argv[0]], array_slice($argv, 2)));
$tool->execute();
