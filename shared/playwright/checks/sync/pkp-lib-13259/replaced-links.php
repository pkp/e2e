<?php
/**
 * PR review of pkp/pkp-lib#13259 (stable-3_5_0) and #14138 (main), for pkp/pkp-lib#11154: which
 * one-click reviewer links Invitation::invite() deletes, on the app's own code and a dataset
 * fleet's database.
 *   1. links for reviews A and B, then a new one for A: only A's old link goes;
 *   2. a new link for A while the reviewer opens A's current one, between the read of the links to
 *      delete and the delete (a query listener marks it accepted there): the accepted row stays.
 *      The base has no such gap: it reads and deletes in one statement, so the listener never fires.
 * Rows it makes are removed at the end.
 *
 * Usage: PKP_CONFIG_FILE=<fleet config> php replaced-links.php <appRoot> <contextPath>
 */
define('APP_ROOT', $argv[1]);
require_once APP_ROOT . '/tools/bootstrap.php';

use APP\core\Application;
use Illuminate\Support\Facades\DB;
use PKP\invitation\core\enums\InvitationStatus;
use PKP\invitation\invitations\reviewerAccess\ReviewerAccessInvite;

class ReplacedLinksCli extends \PKP\cliTool\CommandLineTool
{
    private array $made = [];

    private function invite(int $userId, int $contextId, int $reviewId): int
    {
        $invitation = new ReviewerAccessInvite();
        $invitation->initialize($userId, $contextId, null);
        $invitation->getPayload()->reviewAssignmentId = $reviewId;
        $invitation->updatePayload();
        if (!$invitation->invite()) {
            throw new Exception("invite() refused for review {$reviewId}");
        }
        return $this->made[] = $invitation->getId();
    }

    private function rows(array $names): array
    {
        $status = DB::table('invitations')->whereIn('invitation_id', array_values($names))->pluck('status', 'invitation_id');
        return array_map(fn ($id) => $status[$id] ?? 'deleted', $names);
    }

    public function execute(): void
    {
        $context = Application::getContextDAO()->getByPath($this->argv[1]);
        $reviews = DB::table('review_assignments')->orderBy('review_id')->limit(2)->get();
        // A reviewer with no link of their own, so that nothing of the dataset is touched
        $userId = (int) DB::table('users')
            ->whereNotIn('user_id', DB::table('invitations')->whereNotNull('user_id')->select('user_id'))
            ->max('user_id');
        [$a, $b] = [(int) $reviews[0]->review_id, (int) $reviews[1]->review_id];
        $contextId = (int) $context->getId();

        try {
            $ids = ['A1' => $this->invite($userId, $contextId, $a), 'B1' => $this->invite($userId, $contextId, $b)];
            $ids['A2'] = $this->invite($userId, $contextId, $a);
            $out = ['new link for A' => $this->rows($ids)];

            $fired = false;
            DB::listen(function ($query) use (&$fired, $ids) {
                if ($fired || !preg_match('/^select .*invitations.*invitation_id\W+!=/is', $query->sql)) {
                    return;
                }
                $fired = true;
                DB::table('invitations')->where('invitation_id', $ids['A2'])->update(['status' => InvitationStatus::ACCEPTED->value]);
            });
            $ids['A3'] = $this->invite($userId, $contextId, $a);
            $out['new link for A, A2 opened meanwhile'] = ['listener fired' => $fired] + $this->rows($ids);
        } finally {
            DB::table('invitations')->whereIn('invitation_id', $this->made)->delete();
        }
        echo json_encode($out, JSON_PRETTY_PRINT), "\n";
    }
}

$tool = new ReplacedLinksCli($argv);
$tool->execute();
