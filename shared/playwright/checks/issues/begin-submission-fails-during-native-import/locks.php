<?php
// U21 A32, A33 and U40 A27, the locks alone: two connections on a copy of `publication_settings` with 300
// publications, on MySQL or MariaDB. One plays the import: an open transaction that has stored the settings of
// publication 301, then runs one statement of EntityUpdate::updateSettings() on it. The other stores a setting:
// for the next new publication (302), or a first French title of the newest one before the import (300).
// Prints which of them waits (error 1205 after 1 s).
//   php locks.php <port> <database>       user and password pkp; the copy is dropped at the end
[, $port, $db] = $argv;
$connect = fn () => new PDO("mysql:host=127.0.0.1;port={$port};dbname={$db}", 'pkp', 'pkp', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$import = $connect();
$other = $connect();
$t = 'u21i_copy';
$other->exec('SET SESSION innodb_lock_wait_timeout = 1');
$store = "INSERT INTO {$t} (publication_id, locale, setting_name, setting_value) VALUES ";
$fill = function () use ($import, $t, $store) {
    $import->exec("DROP TABLE IF EXISTS {$t}");
    $import->exec("CREATE TABLE {$t} LIKE publication_settings");
    $rows = array_map(fn ($i) => "({$i}, '', 'seq', '0'), ({$i}, 'en', 'title', 'T{$i}')", range(1, 300));
    $import->exec($store . implode(', ', $rows));
    $import->query("ANALYZE TABLE {$t}")->fetchAll();
};
$statements = [
    'nothing more (the fix)' => null,
    'DELETE that matches no row (today)' => "DELETE FROM {$t} WHERE publication_id = 301 AND setting_name IN ('subtitle', 'pages', 'licenseUrl')",
    'UPDATE to the same value (today)' => "UPDATE {$t} SET setting_value = '0' WHERE publication_id = 301 AND locale = '' AND setting_name = 'seq' LIMIT 1",
];
$others = [
    'a setting of the next publication' => $store . "(302, 'en', 'title', 'New')",
    'a French title of the newest' => $store . "(300, 'fr_CA', 'title', 'Un titre')",
];
echo $import->query('SELECT VERSION()')->fetchAll()[0][0], "\n";
foreach (['REPEATABLE READ', 'READ COMMITTED'] as $level) {
    foreach ($statements as $what => $statement) {
        echo "import at {$level}, {$what}\n";
        foreach ($others as $name => $query) {
            $fill();
            $import->exec("SET TRANSACTION ISOLATION LEVEL {$level}");
            $import->exec('START TRANSACTION');
            $import->exec($store . "(301, '', 'seq', '0')");
            $import->exec($store . "(301, 'en', 'title', 'T301')");
            $statement && $import->exec($statement);
            try {
                $other->exec($query);
                $result = 'goes through';
            } catch (PDOException $e) {
                $result = "waits (error {$e->errorInfo[1]})";
            }
            $import->exec('ROLLBACK');
            printf("    %-36s %s\n", $name, $result);
        }
    }
}
$import->exec("DROP TABLE {$t}");
