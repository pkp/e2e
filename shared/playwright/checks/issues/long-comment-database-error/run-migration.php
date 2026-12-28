<?php
// Fix trial for fix-<app>.diff: runs the proposed migration's up() on an install already at the current version
// (tools/upgrade.php would skip it) and prints the two columns before and after. With the diff applied:
//   PKP_CONFIG_FILE=<the install's config> php run-migration.php <app root> [read]     (read: print the columns only)
require $argv[1] . '/tools/bootstrap.php';

class RunMig extends \PKP\cliTool\CommandLineTool
{
    public function columns(string $when): void
    {
        foreach (['user_comments' => 'comment_text', 'user_comment_reports' => 'note'] as $table => $column) {
            $c = collect(\Illuminate\Support\Facades\Schema::getColumns($table))->firstWhere('name', $column);
            echo "{$when}: {$table}.{$column} {$c['type']}, " . ($c['nullable'] ? 'nullable' : 'not null') . ", \"{$c['comment']}\"\n";
        }
    }

    public function execute()
    {
        $this->columns('columns');
        if (in_array('read', $this->argv)) {
            return;
        }
        $class = \PKP\migration\upgrade\v3_6_0\I11769_UserCommentTextType::class;
        (new \ReflectionClass($class))->newInstanceWithoutConstructor()->up();
        $this->columns('after up()');
    }
}
(new RunMig(array_merge(['run-migration.php'], array_slice($argv, 2))))->execute();
