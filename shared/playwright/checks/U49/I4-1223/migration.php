<?php
// The failing migration alone, on MySQL or MariaDB: `main`'s I4860_MigratePublicationAddCreatedAt::up() over two
// hand-made tables holding one submission sent in and one unfinished (check.js here is the whole upgrade, PostgreSQL only).
//   npm run db -- start mysql ; npm run db -- sql mysql "create database i23i4_my; grant all on i23i4_my.* to 'pkp'@'%'"
//   php shared/playwright/checks/U49/I4-1223/migration.php <port> <user> <password> i23i4_my
//   npm run db -- sql mysql "drop database i23i4_my; revoke all on i23i4_my.* from 'pkp'@'%'" ; npm run db -- stop
$lib = dirname(__DIR__, 5) . '/checkouts/ojs/lib/pkp';
require $lib . '/lib/vendor/autoload.php';
require_once $lib . '/classes/migration/Migration.php';
require_once $lib . '/classes/migration/upgrade/v3_6_0/I4860_MigratePublicationAddCreatedAt.php';
use Illuminate\Database\Capsule\Manager;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

[, $port, $user, $password, $name] = $argv;
$db = new Manager();
// The keys PKPContainer sets: no `strict` and no `modes`, so the server's own sql_mode stands.
$db->addConnection(['driver' => 'mysql', 'host' => '127.0.0.1', 'port' => $port, 'database' => $name, 'username' => $user, 'password' => $password, 'charset' => 'utf8', 'collation' => 'utf8_general_ci']);
$container = $db->getContainer();
$container->instance('db', $db->getDatabaseManager());
$container->bind('db.schema', fn () => $db->getConnection()->getSchemaBuilder());
Illuminate\Support\Facades\Facade::setFacadeApplication($container);

echo DB::selectOne('select version() v')->v, "\n";
foreach (['server default' => null, 'strict off' => "set session sql_mode = 'NO_ENGINE_SUBSTITUTION'"] as $label => $mode) {
    if ($mode) {
        DB::statement($mode);
    }
    Schema::dropIfExists('publications');
    Schema::dropIfExists('submissions');
    Schema::create('submissions', function ($t) { $t->bigInteger('submission_id')->autoIncrement(); $t->datetime('date_submitted')->nullable(); });
    Schema::create('publications', function ($t) { $t->bigInteger('publication_id')->autoIncrement(); $t->bigInteger('submission_id'); $t->datetime('last_modified')->nullable(); });
    DB::table('submissions')->insert([['date_submitted' => '2026-01-01 10:00:00'], ['date_submitted' => null]]);
    DB::table('publications')->insert([['submission_id' => 1, 'last_modified' => '2026-02-01 10:00:00'], ['submission_id' => 2, 'last_modified' => '2026-02-02 10:00:00']]);
    echo "\n[{$label}] sql_mode=", DB::selectOne('select @@sql_mode m')->m, "\n";
    $migration = (new ReflectionClass(PKP\migration\upgrade\v3_6_0\I4860_MigratePublicationAddCreatedAt::class))->newInstanceWithoutConstructor();
    try {
        $migration->up();
        echo "up(): done\n";
    } catch (Exception $e) {
        echo 'up(): ', $e->getMessage(), "\n";
    }
    echo json_encode(DB::table('publications')->get()), "\n";
}
Schema::dropIfExists('publications');
Schema::dropIfExists('submissions');
