<?php

/**
 * @file classes/testing/SeedTransaction.php
 *
 * Copyright (c) 2026 Simon Fraser University
 * Copyright (c) 2026 John Willinsky
 * Distributed under the GNU GPL v3. For full terms see the file docs/COPYING.
 *
 * @class SeedTransaction
 *
 * @brief Opens the transaction a scenario build runs in.
 *
 * On MySQL and MariaDB the build's transaction reads committed rows, as
 * PostgreSQL's does by default. Under their own default (repeatable read) a
 * DELETE that matches no row locks the gap at the end of the index until the
 * commit, and the app deletes before it inserts (an author's roles, a
 * context's settings): two workers seeding at once each hold that gap and
 * each wait on the other's insert, a deadlock on every busy run (the first
 * MySQL and MariaDB runs, 2026-11-12: sixteen first attempts and U65 S5/S6).
 * The app itself commits each statement on its own, so it never holds the
 * gap; only the build's long transaction does. The level is set for this one
 * transaction: the connection is persistent, and the requests under test
 * keep the database's default.
 *
 * A build commits right after each statement that writes a notification and
 * goes on in a new transaction (commitNotificationWrites()), whichever step
 * or app code ran it.
 */

namespace PKP\testing;

use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Support\Facades\DB;

class SeedTransaction
{
    /** Whether a build's transaction is open: off inside outside(), whose step may open one of the app's own. */
    private static bool $open = false;

    private static bool $listening = false;

    public static function begin(): void
    {
        if (in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
            DB::statement('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
        }
        DB::beginTransaction();
        self::$open = true;
        self::commitNotificationWrites();
    }

    /**
     * From the first begin() on, every statement of a build that writes
     * `notifications` or `notification_settings` is committed at once. A
     * build notifies people other tests act for (a roster reviewer, the
     * section's editors), and held those rows to its commit; a request under
     * test that removes one notification of such a person ("Mark as
     * Complete" on a review: the reviewer's task) runs a delete MySQL and
     * MariaDB may serve from the index on user_id, which locks all the
     * person's rows and the gaps between: it waited on the build's row, the
     * build's next notification fell into a gap the request held, and InnoDB
     * rolled the request back, a 500 on the screen (ci-triage "Flake watch",
     * the U26 S12 deadlock). The settings count too: their foreign key locks
     * the notification's row. A listener and not a wrapper around the steps,
     * because nearly every app call of a build notifies someone (the submit,
     * a decision, a reviewer added, a review sent, a galley, a task). Inside
     * a transaction the app itself opened (a level above the build's) nothing
     * is committed. As with outside(), a build that fails later leaves what
     * was committed behind, under its tag.
     */
    private static function commitNotificationWrites(): void
    {
        if (self::$listening) {
            return;
        }
        self::$listening = true;
        DB::listen(function (QueryExecuted $query) {
            if (self::$open && DB::transactionLevel() === 1 && preg_match('/^\s*(insert\s+into|update|delete\s+from)\s+[`"]?notification(s|_settings)\b/i', $query->sql)) {
                DB::commit();
                self::begin();
            }
        });
    }

    /**
     * Runs one step of a build outside its transaction, each statement
     * committing on its own as a request under test does, and resumes the
     * transaction after it. For a step whose app code runs a statement that
     * scans a whole table: on MySQL and MariaDB a request under test runs
     * that statement at the database's default (repeatable read), which
     * X-locks every row it passes, so a scan in a request waits on the rows
     * this build inserted and not yet committed, and the same scan in the
     * build then waits on the rows the request holds: a deadlock, and the
     * request, the lighter side, is rolled back (an OMP chapter save's
     * `update-chapter` answered 500 beside a build with files[] and
     * chapters[]: ci-triage "Flake watch", the U72 chapter-save deadlock). What the
     * build wrote before the step is committed by it, so a step that fails
     * leaves that part of the build behind (its tag keeps it apart).
     *
     * @template T
     *
     * @param callable(): T $step
     *
     * @return T
     */
    public static function outside(callable $step): mixed
    {
        $levels = DB::transactionLevel();
        self::$open = false;
        while (DB::transactionLevel() > 0) {
            DB::commit();
        }
        try {
            return $step();
        } finally {
            for ($i = 0; $i < $levels; $i++) {
                $i === 0 ? self::begin() : DB::beginTransaction();
            }
        }
    }
}
