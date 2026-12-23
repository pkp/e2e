<?php
// Companion of locks.php for what a publication's update writes outside the settings tables: its keywords
// (`controlled_vocab_entries`, their names in `controlled_vocab_entry_settings`) and its categories
// (`publication_categories`). Two connections on copies of the three tables, on MySQL or MariaDB, at both
// isolation levels. One plays the import: an open transaction that has stored publication 301 (its keyword list is 301 too),
// with or without a keyword and a category, then runs the statements of the update after the insert. The other
// stores a first keyword or category of the newest publication before the import (300) or of the next one (100000).
// Prints which of them waits (error 1205 after 1 s).
//   php locks-keywords.php <port> <database>       user and password pkp; the copies are dropped at the end
[, $port, $db] = $argv;
$connect = fn () => new PDO("mysql:host=127.0.0.1;port={$port};dbname={$db}", 'pkp', 'pkp', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$import = $connect();
$other = $connect();
$other->exec('SET SESSION innodb_lock_wait_timeout = 1');
$drop = fn () => $import->exec('DROP TABLE IF EXISTS u21k_names, u21k_entries, u21k_categories');
$fill = function () use ($import, $drop) {
    $drop();
    $import->exec('CREATE TABLE u21k_entries LIKE controlled_vocab_entries');
    $import->exec('CREATE TABLE u21k_names LIKE controlled_vocab_entry_settings');
    $import->exec('ALTER TABLE u21k_names ADD FOREIGN KEY (controlled_vocab_entry_id) REFERENCES u21k_entries (controlled_vocab_entry_id) ON DELETE CASCADE');
    $import->exec('CREATE TABLE u21k_categories LIKE publication_categories');
    $list = fn (string $row) => implode(', ', array_map(fn ($i) => str_replace('#', $i, $row), range(1, 299)));
    $import->exec('INSERT INTO u21k_entries (controlled_vocab_entry_id, controlled_vocab_id, seq) VALUES ' . $list('(#, #, 1)'));
    $import->exec('INSERT INTO u21k_names (controlled_vocab_entry_id, locale, setting_name, setting_value) VALUES ' . $list("(#, 'en', 'name', 'K#')"));
    $import->exec('INSERT INTO u21k_categories (publication_id, category_id) VALUES ' . $list('(#, 1)'));
    foreach (['u21k_entries', 'u21k_names', 'u21k_categories'] as $t) {
        $import->query("ANALYZE TABLE {$t}")->fetchAll();
    }
};
$keyword = fn (int $list, int $entry) => [
    "INSERT INTO u21k_entries (controlled_vocab_entry_id, controlled_vocab_id, seq) VALUES ({$entry}, {$list}, 1)",
    "INSERT INTO u21k_names (controlled_vocab_entry_id, locale, setting_name, setting_value) VALUES ({$entry}, 'en', 'name', 'New')",
];
$category = fn (int $publication) => ["INSERT INTO u21k_categories (publication_id, category_id) VALUES ({$publication}, 1) ON DUPLICATE KEY UPDATE category_id = VALUES(category_id)"];
$cases = [
    'keywords' => [
        'none imported, nothing more' => [],
        'none imported, DELETE by list (today)' => ['DELETE FROM u21k_entries WHERE controlled_vocab_id = 301'],
        'one imported, nothing more' => $keyword(301, 301),
        'one imported, DELETE by list, stored again (today)' => [...$keyword(301, 301), 'DELETE FROM u21k_entries WHERE controlled_vocab_id = 301', ...$keyword(301, 302)],
        'one imported, DELETE by entry, stored again' => [...$keyword(301, 301), 'DELETE FROM u21k_entries WHERE controlled_vocab_entry_id IN (301)', ...$keyword(301, 302)],
    ],
    'categories' => [
        'none imported, nothing more' => [],
        'none imported, DELETE (today)' => ['DELETE FROM u21k_categories WHERE publication_id = 301 AND 1 = 1'],
        'one imported, nothing more' => $category(301),
        'one imported, stored again, no DELETE' => [...$category(301), ...$category(301)],
        'one imported, stored again, DELETE of the others (today)' => [...$category(301), ...$category(301), 'DELETE FROM u21k_categories WHERE publication_id = 301 AND category_id NOT IN (1)'],
    ],
];
echo $import->query('SELECT VERSION()')->fetchAll()[0][0], "\n";
foreach (['REPEATABLE READ', 'READ COMMITTED'] as $level) {
    foreach ($cases as $kind => $imports) {
        echo "{$kind}, import at {$level}\n";
        foreach ($imports as $what => $statements) {
            $results = [];
            foreach (['newest' => 300, 'next' => 100000] as $name => $id) {
                $fill();
                $import->exec("SET TRANSACTION ISOLATION LEVEL {$level}");
                $import->exec('START TRANSACTION');
                foreach ($statements as $statement) {
                    $import->exec($statement);
                }
                $results[$name] = 'goes through';
                foreach ($kind === 'keywords' ? $keyword($id, 100000) : $category($id) as $i => $statement) {
                    try {
                        $other->exec($statement);
                    } catch (PDOException $e) {
                        $results[$name] = "waits ({$e->errorInfo[1]}, statement " . ($i + 1) . ')';
                        break;
                    }
                }
                $import->exec('ROLLBACK');
            }
            printf("    %-58s newest: %-28s next: %s\n", $what, $results['newest'], $results['next']);
        }
    }
}
$drop();
