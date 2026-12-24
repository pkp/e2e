<?php
/**
 * PR review check — pkp/pkp-lib#13767 round 8: a citation lookup job that read a reference before a Body Text
 * save moved it. `edit()` (what the jobs called before pkp-lib 9c163348e7) against `editMetadata()`; every case
 * runs in a transaction that is rolled back.
 *   cd checkouts/ojs && PKP_CONFIG_FILE=$PWD/config.test.inc.php php ../../shared/playwright/checks/sync/pkp-lib-13767/job-race.php
 */
require getcwd() . '/tools/bootstrap.php';
use APP\facades\Repo;
use Illuminate\Support\Facades\DB;

$pub = DB::table('citations')->groupBy('publication_id')->havingRaw('count(*) >= 3')->min('publication_id');
foreach (['edit', 'editMetadata'] as $method) {
    foreach (['first moved last' => 'reverse', 'last moved first' => 'last'] as $label => $how) {
        DB::beginTransaction();
        try {
            $ids = DB::table('citations')->where('publication_id', $pub)->orderBy('seq')->pluck('citation_id')->all();
            $citation = Repo::citation()->get((int) ($how === 'reverse' ? $ids[0] : end($ids)));
            Repo::citation()->syncBibliographyOrder($pub, array_reverse($ids));
            $citation->setData('doi', '10.1234/race');
            $method === 'edit' ? Repo::citation()->edit($citation, []) : Repo::citation()->editMetadata($citation);
            $after = DB::table('citations')->where('publication_id', $pub)->orderBy('seq')->pluck('citation_id')->all();
            $doi = Repo::citation()->get($citation->getId())->getData('doi');
            echo "{$method}, {$label}: order " . ($after === array_reverse($ids) ? 'kept' : 'CHANGED') . ", doi {$doi}\n";
        } catch (Throwable $e) {
            echo "{$method}, {$label}: " . get_class($e) . ': ' . substr($e->getMessage(), 0, 140) . "\n";
        } finally {
            DB::rollBack();
        }
    }
}
