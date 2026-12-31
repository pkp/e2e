<?php
/**
 * U52 on stable-3_5_0, claim check K2, evidence not a step: what PaypalPaymentPlugin::handle() runs once PayPal has confirmed a
 * payment, PaymentManager::fulfillQueuedPayment(), on one queued payment, with the request answering the payment's own journal or press
 * (a subscription payment reads it). The gateway itself is not called. Called by k2.js (parts `online` and `omp`).
 *
 * Usage, in the app root, with PKP_CONFIG_FILE naming the install's config:  php <path>/fulfil.php <queuedPaymentId>
 */
define('APP_ROOT', getcwd());
require_once APP_ROOT . '/tools/bootstrap.php';

use APP\core\Application;
use PKP\core\PKPRequest;
use PKP\db\DAORegistry;

class K2Request extends PKPRequest
{
    public $k2Context = null;

    public function getContext(): ?\PKP\context\Context
    {
        return $this->k2Context;
    }
}

class K2Fulfil extends \PKP\cliTool\CommandLineTool
{
    public function execute()
    {
        $id = (int) ($this->argv[0] ?? 0);
        $queued = DAORegistry::getDAO('QueuedPaymentDAO')->getById($id);
        if (!$queued) {
            echo json_encode(['id' => $id, 'error' => 'no such queued payment']) . "\n";
            return;
        }
        $context = Application::getContextDAO()->getById($queued->getContextId());
        $request = new K2Request();
        $request->k2Context = $context;
        $out = ['id' => $id, 'type' => $queued->getType(), 'amount' => $queued->getAmount(), 'currency' => $queued->getCurrencyCode()];
        try {
            $out['fulfilled'] = Application::get()->getPaymentManager($context)->fulfillQueuedPayment($request, $queued, 'PaypalPayment');
        } catch (\Throwable $e) {
            $out['threw'] = get_class($e) . ': ' . substr($e->getMessage(), 0, 200) . ' at ' . str_replace(APP_ROOT . '/', '', $e->getFile()) . ':' . $e->getLine();
            $out['caught by handle()'] = $e instanceof \Exception;
        }
        $out['still queued'] = (bool) DAORegistry::getDAO('QueuedPaymentDAO')->getById($id);
        echo json_encode($out) . "\n";
    }
}

(new K2Fulfil($argv ?? []))->execute();
