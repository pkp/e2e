<?php
/**
 * Issue report docs/issues/pkp-lib-12705-bulk-text-update-stops-with-error.md (pkp/pkp-lib#12705, items 1 and 2):
 * SettingsBuilder::update() and delete() on a query that is not built from a loaded record.
 * No screen reaches this, so the check calls the models as a plugin or a script would, in the
 * application's own command-line frame. Each case plants its own announcements in a transaction that
 * is rolled back, so the install is left as it was. One JSON line per case: what the call returned or
 * threw, the rows after it, the statements a delete sent to announcement_settings.
 *
 *   u1  query update of the title of two of three announcements
 *   u2  the same with a column of the main table beside the title (is the column written before the error?)
 *   u3  the same on user groups (another model): the names of roles 2 and 3 of three (the report's snippet)
 *   u4  an update through a loaded record's newQuery(), aimed at another record
 *   u5  an update through the query of a loaded collection, toQuery(), of two records
 *   d1  query delete of one of two announcements; "null key" says the settings delete looked for no record
 *   d2  the same with the database's cascade taken off announcement_settings first (a table without one)
 *   d3  a delete through a loaded record's newQuery(), aimed at another record, cascade off as in d2
 *   d4  a delete through a loaded collection's toQuery(), as tools/cleanReviewerInterests.php --remove does, cascade off
 *   c1  control: find()->update() and find()->delete(), as the screens do
 *   n1  neighbour: a query delete over a join; n2 a query update of a main-table column only;
 *       n3 a query delete filtered on the title
 *   s1–s4 (item 3, docs/issues/U14-A24-landing-page-logs-warnings-per-comment.md): select() of a setting
 *       alone, of the key and a setting, and of a main-table column without the key; s4 the last over
 *       three records, counted
 *
 * Usage: PKP_CONFIG_FILE=<app root>/config.inc.php php check.php <app root>
 */
$root = rtrim($argv[1], '/');
define('INDEX_FILE_LOCATION', $root . '/index.php');
chdir($root);
require $root . '/lib/pkp/classes/cliTool/CommandLineTool.php';

use APP\core\Application;
use Illuminate\Support\Facades\DB;
use PKP\announcement\Announcement;
use PKP\userGroup\UserGroup;

class BulkTextUpdateCheck extends \PKP\cliTool\CommandLineTool
{
    private array $sql = [];

    private function plant(string $title, ?int $typeId = null): int
    {
        $id = DB::table('announcements')->insertGetId([
            'assoc_type' => Application::get()->getContextAssocType(), 'assoc_id' => 1, 'type_id' => $typeId, 'date_posted' => '2026-01-01 00:00:00',
        ], 'announcement_id');
        DB::table('announcement_settings')->insert(['announcement_id' => $id, 'locale' => 'en', 'setting_name' => 'title', 'setting_value' => $title]);
        return $id;
    }

    private function type(): int
    {
        return DB::table('announcement_types')->insertGetId(['context_id' => 1], 'type_id');
    }

    /** The announcement's row, its type and its stored title; an orphaned title shows as row false, title set */
    private function state(int ...$ids): array
    {
        return array_map(function ($id) {
            $row = DB::table('announcements')->where('announcement_id', $id)->first();
            return [
                'row' => (bool) $row,
                'typed' => $row ? $row->type_id !== null : null,
                'title' => DB::table('announcement_settings')->where('announcement_id', $id)->where('setting_name', 'title')->value('setting_value'),
            ];
        }, $ids);
    }

    private function attempt(callable $call): mixed
    {
        try {
            return $call();
        } catch (\Throwable $e) {
            return get_class($e) . ': ' . substr(strtok($e->getMessage(), "\n"), 0, 260);
        }
    }

    private function dropCascade(): void
    {
        $name = DB::selectOne("select conname from pg_constraint where conrelid = 'announcement_settings'::regclass and contype = 'f'")->conname;
        DB::statement("alter table announcement_settings drop constraint {$name}");
    }

    private function run(string $name, callable $case): void
    {
        $warnings = [];
        $this->sql = [];
        set_error_handler(function ($no, $str) use (&$warnings) {
            $warnings[] = $str;
            return true;
        });
        DB::beginTransaction();
        $out = ['case' => $name] + (array) $this->attempt($case);
        DB::rollBack();
        restore_error_handler();
        $out['warnings'] = array_values(array_unique($warnings));
        echo json_encode($out, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), "\n";
    }

    public function execute(): void
    {
        DB::listen(function ($q) {
            if (str_starts_with($q->sql, 'delete from "announcement_settings"')) {
                $this->sql[] = $q->sql;
            }
        });

        $this->run('u1 query update of the title', function () {
            [$a, $b, $c] = [$this->plant('A'), $this->plant('B'), $this->plant('C')];
            $r = $this->attempt(fn () => Announcement::query()->whereIn('announcement_id', [$a, $b])->update(['title' => ['en' => 'New title']]));
            return ['returned' => $r, 'state' => $this->state($a, $b, $c)];
        });
        $this->run('u2 query update of the title and the type', function () {
            [$a, $b, $t] = [$this->plant('A'), $this->plant('B'), $this->type()];
            $r = $this->attempt(fn () => Announcement::query()->whereIn('announcement_id', [$a])->update(['type_id' => $t, 'title' => ['en' => 'New title']]));
            return ['returned' => $r, 'state' => $this->state($a, $b)];
        });
        $this->run('u3 query update of the names of two user groups', function () {
            $ids = [2, 3, 4]; // the dataset's first three roles of the journal (press, server)
            $names = fn () => array_map(fn ($id) => DB::table('user_group_settings')->where('user_group_id', $id)->where('setting_name', 'name')->where('locale', 'en')->value('setting_value'), $ids);
            $before = $names();
            $r = $this->attempt(fn () => UserGroup::query()->whereIn('user_group_id', array_slice($ids, 0, 2))->update(['name' => ['en' => 'New name']]));
            return ['returned' => $r, 'ids' => $ids, 'before' => $before, 'after' => $names()];
        });
        $this->run('u4 newQuery() of loaded A, update of B', function () {
            [$a, $b] = [$this->plant('A'), $this->plant('B')];
            $r = $this->attempt(fn () => Announcement::find($a)->newQuery()->where('announcement_id', $b)->update(['title' => ['en' => 'New title']]));
            return ['returned' => $r, 'state (A, B)' => $this->state($a, $b)];
        });
        $this->run('u5 toQuery() of loaded A and B, update of both', function () {
            [$a, $b] = [$this->plant('A'), $this->plant('B')];
            $r = $this->attempt(fn () => Announcement::query()->whereIn('announcement_id', [$a, $b])->orderBy('announcement_id')->get()->toQuery()->update(['title' => ['en' => 'New title']]));
            return ['returned' => $r, 'state (A, B)' => $this->state($a, $b)];
        });
        $this->run('d1 query delete', function () {
            [$a, $b] = [$this->plant('A'), $this->plant('B')];
            $r = $this->attempt(fn () => Announcement::query()->where('announcement_id', $a)->delete());
            return ['returned' => $r, 'state' => $this->state($a, $b), 'settings delete' => $this->sql];
        });
        $this->run('d2 query delete, no cascade', function () {
            [$a, $b] = [$this->plant('A'), $this->plant('B')];
            $this->dropCascade();
            $r = $this->attempt(fn () => Announcement::query()->where('announcement_id', $a)->delete());
            return ['returned' => $r, 'state' => $this->state($a, $b)];
        });
        $this->run('d3 newQuery() of loaded A, delete of B, no cascade', function () {
            [$a, $b] = [$this->plant('A'), $this->plant('B')];
            $this->dropCascade();
            $r = $this->attempt(fn () => Announcement::find($a)->newQuery()->where('announcement_id', $b)->delete());
            return ['returned' => $r, 'state (A, B)' => $this->state($a, $b)];
        });
        $this->run('d4 toQuery() of loaded A and B, delete of both, no cascade', function () {
            [$a, $b] = [$this->plant('A'), $this->plant('B')];
            $this->dropCascade();
            $r = $this->attempt(fn () => Announcement::query()->whereIn('announcement_id', [$a, $b])->orderBy('announcement_id')->get()->toQuery()->delete());
            return ['returned' => $r, 'state (A, B)' => $this->state($a, $b)];
        });
        $this->run('c1 control: loaded records', function () {
            [$a, $b] = [$this->plant('A'), $this->plant('B')];
            $r = [$this->attempt(fn () => Announcement::find($a)->update(['title' => ['en' => 'New title']])), $this->attempt(fn () => Announcement::find($b)->delete())];
            return ['returned' => $r, 'state' => $this->state($a, $b)];
        });
        $this->run('n1 query delete over a join', function () {
            [$a, $b] = [$this->plant('A'), $this->plant('B')];
            $r = $this->attempt(fn () => Announcement::query()->join('announcement_settings as s', 's.announcement_id', '=', 'announcements.announcement_id')->where('s.setting_value', 'A')->delete());
            return ['returned' => $r, 'state' => $this->state($a, $b)];
        });
        $this->run('n2 query update of the type only', function () {
            [$a, $b, $t] = [$this->plant('A'), $this->plant('B'), $this->type()];
            $r = $this->attempt(fn () => Announcement::query()->where('announcement_id', $a)->update(['type_id' => $t]));
            return ['returned' => $r, 'state' => $this->state($a, $b)];
        });
        $this->run('n3 query delete by title', function () {
            [$a, $b] = [$this->plant('lt25d A'), $this->plant('B')];
            $r = $this->attempt(fn () => Announcement::query()->where('title', 'lt25d A')->delete());
            return ['returned' => $r, 'state' => $this->state($a, $b)];
        });
        foreach (['s1 select title' => ['title'], 's2 select key and title' => ['announcement_id', 'title'], 's3 select a main-table column' => ['assoc_id']] as $name => $columns) {
            $this->run($name, function () use ($columns) {
                $a = $this->plant('A');
                return ['returned' => $this->attempt(fn () => Announcement::query()->select($columns)->where('announcement_id', $a)->first()?->getAttributes())];
            });
        }
        $this->run('s4 select a main-table column of three records', function () {
            $ids = [$this->plant('A'), $this->plant('B'), $this->plant('C')];
            return ['returned' => $this->attempt(fn () => Announcement::query()->select(['assoc_id'])->whereIn('announcement_id', $ids)->get()->count())];
        });
    }
}

(new BulkTextUpdateCheck([$argv[0]]))->execute();
