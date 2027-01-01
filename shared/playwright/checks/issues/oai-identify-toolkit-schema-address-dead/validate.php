<?php
// php validate.php answer.xml
// Checks an OAI-PMH answer as a validator does: loads every schema the answer names in
// xsi:schemaLocation from its address, then validates the answer against them.
libxml_use_internal_errors(true);
ini_set('default_socket_timeout', 15);
$answer = new DOMDocument();
$answer->load($argv[1]) || exit("not well-formed\n");
$schemas = [];
foreach ((new DOMXPath($answer))->query('//@*[local-name()="schemaLocation"]') as $attribute) {
    foreach (array_chunk(preg_split('/\s+/', trim($attribute->value)), 2) as [$namespace, $address]) {
        $schemas[$namespace] = $address;
    }
}
$all = '<schema xmlns="http://www.w3.org/2001/XMLSchema">';
foreach ($schemas as $namespace => $address) {
    $all .= '<import namespace="' . htmlspecialchars($namespace) . '" schemaLocation="' . htmlspecialchars($address) . '"/>';
}
echo @$answer->schemaValidateSource($all . '</schema>') ? "valid\n" : "not valid\n";
foreach (libxml_get_errors() as $error) {
    echo trim($error->message), "\n";
}
