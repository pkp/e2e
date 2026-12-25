<?php
/**
 * The Steps of docs/issues/pkp-lib-12705-bulk-text-update-stops-with-error.md: three updates of roles, on PKP's
 * default test dataset. Prints each call's outcome and the roles' names after it. It CHANGES the install.
 * Run it from the application's folder:  php <this file>
 */
require getcwd() . '/tools/bootstrap.php';

use Illuminate\Support\Facades\DB;
use PKP\userGroup\UserGroup;

$roles = new class () extends \PKP\cliTool\CommandLineTool {
    private function show(string $call, callable $update): void
    {
        try {
            $result = json_encode($update());
        } catch (\Throwable $e) {
            $result = get_class($e) . ': ' . $e->getMessage();
        }
        echo "{$call}\n  {$result}\n";
        foreach ([2, 3] as $id) {
            $name = DB::table('user_group_settings')->where(['user_group_id' => $id, 'setting_name' => 'name', 'locale' => 'en'])->value('setting_value');
            $masthead = (int) DB::table('user_groups')->where('user_group_id', $id)->value('masthead');
            echo "  role {$id}: name \"{$name}\", masthead {$masthead}\n";
        }
    }

    public function execute(): void
    {
        $this->show('Before', fn () => null);
        $this->show('1. Two roles by query', fn () => UserGroup::query()->whereIn('user_group_id', [2, 3])->update(['name' => ['en' => 'New name']]));
        $other = !DB::table('user_groups')->where('user_group_id', 3)->value('masthead');
        $this->show('2. The name and another column by query, role 3', fn () => UserGroup::query()->where('user_group_id', 3)->update(['masthead' => $other, 'name' => ['en' => 'Newer name']]));
        $this->show('3. Role 2, loaded first', fn () => UserGroup::find(2)->update(['name' => ['en' => 'Loaded name']]));
    }
};
$roles->execute();
