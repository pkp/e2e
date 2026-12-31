<?php
/**
 * U51 claim check K4 on stable-3_5_0 (k4.js beside it runs this file; it has no run of its own): the two subscription tasks
 * run as if it were another day. Both read the day with date(), looked up in their own namespace first, so APP\tasks\date()
 * below hands them the day in $GLOBALS['k4day']; every other line that runs is the version's own.
 *
 * Usage, in the OJS root, PKP_CONFIG_FILE naming an ownServer()'s config (it writes to that copy):
 *   php days.php reminder-year <year> <months|weeks|months-after|weeks-after> <n>  the end dates one year of runs asks for, by the monthly runs and by daily ones
 *   php days.php openaccess-year <year> <issue id> x7        each day of the year run once, seven issues opening three days before … after it
 *   php days.php openaccess-day <Y-m-d>                      one run, its emails left in the queue
 */

namespace APP\tasks {
    function date($format, $timestamp = null)
    {
        return \date($format, $timestamp ?? ($GLOBALS['k4day'] ?? time()));
    }
}

namespace {
    define('APP_ROOT', getcwd());
    require_once APP_ROOT . '/tools/bootstrap.php';

    use Illuminate\Support\Facades\DB;
    use PKP\db\DAORegistry;

    /** Stands in for the two subscription DAOs: notes the end date asked for, finds nobody. */
    class K4AskedDates
    {
        public static array $asked = [];
        public function getByDateEnd($dateEnd, $journalId, $rangeInfo = null)
        {
            self::$asked[$dateEnd] = true;
            return new class () {
                public function next()
                {
                    return null;
                }
            };
        }
    }

    class K4Journals
    {
        public function __construct(private $journal)
        {
        }
        public function getAll($enabledOnly = false)
        {
            return new class ($this->journal) {
                public function __construct(private $journal)
                {
                }
                public function next()
                {
                    $journal = $this->journal;
                    $this->journal = null;
                    return $journal;
                }
            };
        }
    }

    class K4Days extends \PKP\cliTool\CommandLineTool
    {
        private function runOn(string $class, string $day): void
        {
            $GLOBALS['k4day'] = mktime(0, 5, 0, ...array_map('intval', [substr($day, 5, 2), substr($day, 8, 2), substr($day, 0, 4)]));
            $task = new $class();
            (new ReflectionMethod($task, 'executeActions'))->invoke($task);
        }

        private function days(string $from, string $to): array
        {
            $days = [];
            for ($d = new DateTime($from); $d <= new DateTime($to); $d->modify('+1 day')) {
                $days[] = $d->format('Y-m-d');
            }
            return $days;
        }

        public function execute()
        {
            $what = array_shift($this->argv);
            $this->{lcfirst(str_replace('-', '', ucwords($what, '-')))}(...$this->argv);
        }

        private function reminderYear(string $year, string $which, string $n): void
        {
            $journal = new \APP\journal\Journal();
            $journal->setId(1);
            $journal->setData('publishingMode', \APP\journal\Journal::PUBLISHING_MODE_SUBSCRIPTION);
            $journal->setData(['months' => 'numMonthsBeforeSubscriptionExpiryReminder', 'weeks' => 'numWeeksBeforeSubscriptionExpiryReminder',
                'months-after' => 'numMonthsAfterSubscriptionExpiryReminder', 'weeks-after' => 'numWeeksAfterSubscriptionExpiryReminder'][$which], (int) $n);
            $dao = new K4AskedDates();
            DAORegistry::registerDAO('IndividualSubscriptionDAO', $dao);
            DAORegistry::registerDAO('InstitutionalSubscriptionDAO', $dao);
            $journals = new K4Journals($journal);
            DAORegistry::registerDAO('JournalDAO', $journals);
            $out = [];
            foreach (['monthly', 'daily'] as $how) {
                $reached = [];
                $byRun = [];
                foreach ($this->days(($year - 2) . '-01-01', ($year + 2) . '-12-31') as $day) {
                    if ($how === 'monthly' && substr($day, 8) !== '01') {
                        continue;
                    }
                    K4AskedDates::$asked = [];
                    $this->runOn(\APP\tasks\SubscriptionExpiryReminder::class, $day);
                    foreach (array_keys(K4AskedDates::$asked) as $asked) {
                        [$y, $m, $d] = array_map('intval', explode('-', $asked));
                        if ($how === 'monthly' && substr($day, 0, 4) === $year) {
                            $byRun[$day][] = $asked;
                        }
                        if ($y === (int) $year && checkdate($m ?: 13, $d ?: 32, $y)) {
                            $reached[sprintf('%04d-%02d-%02d', $y, $m, $d)][] = $day;
                        }
                    }
                }
                ksort($reached);
                $all = $this->days("{$year}-01-01", "{$year}-12-31");
                $missed = array_values(array_diff($all, array_keys($reached)));
                $out[$how] = ['days' => count($all), 'reached' => count($reached)] + ($how === 'monthly' ? ['dates' => array_keys($reached), 'runs' => $byRun] : ['missed' => $missed])
                    + ['twice' => array_filter($reached, fn ($runs) => count($runs) > 1)];
            }
            echo json_encode($out) . "\n";
        }

        /** The issue ids of the emails queued since the last call, once per batch. */
        private function queued(): array
        {
            $ids = [];
            foreach (DB::table('jobs')->orderBy('id')->get() as $row) {
                $command = json_decode($row->payload, true)['data']['command'] ?? '';
                $job = @unserialize($command);
                if ($job instanceof \APP\jobs\notifications\OpenAccessMailUsers) {
                    $ids[] = (new ReflectionProperty($job, 'issueId'))->getValue($job);
                }
            }
            DB::table('jobs')->delete();
            return $ids;
        }

        private function openaccessYear(string $year, string ...$issues): void
        {
            DB::table('jobs')->delete();
            $odd = [];
            $right = 0;
            foreach ($this->days("{$year}-01-01", "{$year}-12-31") as $day) {
                $opens = [];
                foreach ($issues as $i => $id) {
                    $opens[$id] = date('Y-m-d', strtotime("{$day} " . ($i - 3) . ' days'));
                    DB::table('issues')->where('issue_id', $id)->update(['open_access_date' => $opens[$id] . ' 00:00:00']);
                }
                $this->runOn(\APP\tasks\OpenAccessNotification::class, $day);
                $sent = [];
                foreach ($this->queued() as $id) {
                    $sent[$opens[$id]] = ($sent[$opens[$id]] ?? 0) + 1;
                }
                if ($sent === [$day => 1]) {
                    $right++;
                } else {
                    $odd[$day] = $sent;
                }
            }
            echo json_encode(['year' => $year, 'daysWithOneEmailForThatDayAlone' => $right, 'other' => $odd]) . "\n";
        }

        private function openaccessDay(string $day): void
        {
            $this->runOn(\APP\tasks\OpenAccessNotification::class, $day);
            echo json_encode(['day' => $day, 'jobs' => DB::table('jobs')->count()]) . "\n";
        }
    }

    (new K4Days($argv ?? []))->execute();
}
