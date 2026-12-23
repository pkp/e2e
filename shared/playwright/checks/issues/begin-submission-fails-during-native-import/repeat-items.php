<?php
// Makes a long Native XML import file out of a short one: takes the files and the space between the tags
// out, and repeats the exported items <n> times.      php repeat-items.php native.xml import.xml 600
[, $in, $out, $n] = $argv;
$xml = file_get_contents($in);
$xml = preg_replace('~<(submission_file|article_galley|preprint_galley|publication_format)\b.*?</\1>~s', '', $xml);
$xml = preg_replace('~>\s+<~', '><', $xml);
preg_match('~<(article|monograph|preprint)\b.*</\1>~s', $xml, $items);
file_put_contents($out, str_replace($items[0], str_repeat($items[0] . "\n", (int) $n), $xml));
