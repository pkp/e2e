<?php
// Read-only helper of k2.js (part `doi`): the registration XML the context's configured agency writes for one submission,
// with XML validation off (on the test installs "Export DOIs" answers 400: the schema fetch goes to the dead [proxy]). OJS, OPS.
// Usage: PKP_CONFIG_FILE=<fleet config> php doi-xml.php <app root> <contextPath> <submissionId>
$root = $argv[1];
define('INDEX_FILE_LOCATION', $root . '/index.php');
chdir($root);
require $root . '/lib/pkp/classes/cliTool/CommandLineTool.php';

use APP\core\Application;
use APP\facades\Repo;
use PKP\plugins\PluginRegistry;

class K2DoiXml extends \PKP\cliTool\CommandLineTool
{
    public function execute()
    {
        $context = Application::getContextDAO()->getByPath($this->argv[0]);
        PluginRegistry::loadCategory('generic', true, $context->getId());
        PluginRegistry::loadCategory('importexport', true, $context->getId());
        $agency = $context->getConfiguredDoiAgency();
        $datacite = str_contains(strtolower(get_class($agency)), 'datacite');
        if (method_exists($agency, '_getExportPlugin')) {
            $m = new \ReflectionMethod($agency, '_getExportPlugin');
            $m->setAccessible(true);
            $plugin = $m->invoke($agency);
        } else {
            $plugin = PluginRegistry::getPlugin('importexport', $datacite ? 'DataciteExportPlugin' : 'CrossrefExportPlugin')
                ?: PluginRegistry::getPlugin('importexport', $datacite ? 'DataciteExportPlugin' : 'CrossRefExportPlugin');
            if (!$plugin) {
                $p = new \ReflectionProperty($agency, '_exportPlugin');
                $p->setAccessible(true);
                $plugin = $p->getValue($agency);
            }
        }
        $submission = Repo::submission()->get((int) $this->argv[1]);
        $errors = [];
        echo $plugin->exportXML($datacite ? $submission : [$submission], $plugin->getSubmissionFilter(), $context, true, $errors);
    }
}

$tool = new K2DoiXml(array_merge([$argv[0]], array_slice($argv, 2)));
$tool->execute();
