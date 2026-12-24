<?php
// The failing migration alone, on MySQL or MariaDB (walk.js here is the whole upgrade, on PostgreSQL): `up()` of a
// I4860_MigratePublicationAddCreatedAt.php over two hand-made tables holding a submission sent in, one never submitted,
// one with neither a submission date nor a publication "last_modified" (3.3's CSV tool leaves such a book), and one
// with no date at all.
//   npm run db -- start mysql ; npm run db -- sql mysql "create database h24b_my; grant all on h24b_my.* to 'pkp'@'%'"
//   php <this file> <port> <user> <password> h24b_my <the migration's file, as it is or with fix.diff applied>
//   npm run db -- sql mysql "drop database h24b_my" ; npm run db -- stop mysql
$lib = dirname(__DIR__, 5) . '/checkouts/ojs/lib/pkp';
[, $port, $user, $password, $name, $file] = $argv;
require $lib . '/lib/vendor/autoload.php';
require_once $lib . '/classes/migration/Migration.php';
require_once $file;
use Illuminate\Database\Capsule\Manager;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

$db = new Manager();
// The keys PKPContainer sets: no `strict` and no `modes`, so the server's own sql_mode stands.
$db->addConnection(['driver' => 'mysql', 'host' => '127.0.0.1', 'port' => $port, 'database' => $name, 'username' => $user, 'password' => $password, 'charset' => 'utf8', 'collation' => 'utf8_general_ci']);
$container = $db->getContainer();
$container->instance('db', $db->getDatabaseManager());
$container->bind('db.schema', fn () => $db->getConnection()->getSchemaBuilder());
Illuminate\Support\Facades\Facade::setFacadeApplication($container);

echo DB::selectOne('select version() v')->v, ' sql_mode=', DB::selectOne('select @@sql_mode m')->m, "\n";
Schema::dropIfExists('publications');
Schema::dropIfExists('submissions');
Schema::create('submissions', function ($t) { $t->bigInteger('submission_id')->autoIncrement(); $t->datetime('date_submitted')->nullable(); $t->datetime('last_modified')->nullable(); });
Schema::create('publications', function ($t) { $t->bigInteger('publication_id')->autoIncrement(); $t->bigInteger('submission_id'); $t->datetime('last_modified')->nullable(); });
DB::table('submissions')->insert([['date_submitted' => '2026-01-01 10:00:00', 'last_modified' => '2026-02-01 10:00:00'], ['date_submitted' => null, 'last_modified' => '2026-02-02 10:00:00'], ['date_submitted' => null, 'last_modified' => '2026-02-03 10:00:00'], ['date_submitted' => null, 'last_modified' => null]]);
DB::table('publications')->insert([['submission_id' => 1, 'last_modified' => '2026-02-01 10:00:00'], ['submission_id' => 2, 'last_modified' => '2026-02-02 10:00:00'], ['submission_id' => 3, 'last_modified' => null], ['submission_id' => 4, 'last_modified' => null]]);
$migration = (new ReflectionClass(PKP\migration\upgrade\v3_6_0\I4860_MigratePublicationAddCreatedAt::class))->newInstanceWithoutConstructor();
try {
    $migration->up();
    echo "up(): done\n";
} catch (Exception $e) {
    echo 'up(): ', $e->getMessage(), "\n";
}
echo json_encode(DB::table('publications')->get()), "\n";
Schema::dropIfExists('publications');
Schema::dropIfExists('submissions');
