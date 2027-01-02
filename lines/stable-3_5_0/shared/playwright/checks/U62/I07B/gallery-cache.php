<?php
// U62 I07B: stage the Plugin Gallery's XML in the app's own cache, where PluginGalleryDAO::getCachedDocument()
// reads it (`Cache::remember('pluginGallery-' . md5($url), …)`), since the test installs never reach PKP's site.
// Run in the app root with the fleet's PKP_CONFIG_FILE:
//   php <this> put <xml file>   the file's text under the key of every configured gallery address (10 minutes)
//   php <this> forget           removes those keys again (the install's state before the put)
//   php <this> get              prints, per address, whether a document is cached and its length
// stable-3_5_0's own copy of the root's script, read against its PluginGalleryDAO (the same key, addresses and cache).
// Prints one JSON line: the addresses, the keys and what was done, plus the app's version and name.
require 'tools/bootstrap.php';

use Illuminate\Support\Facades\Cache;
use PKP\config\Config;
use PKP\plugins\PluginGalleryDAO;

$op = $argv[1] ?? 'get';
$urls = json_decode(Config::getVar('security', 'plugin_gallery_urls', '["' . PluginGalleryDAO::PLUGIN_GALLERY_XML_URL . '"]'), true);
$app = \APP\core\Application::get();
$out = ['op' => $op, 'app' => $app->getName(), 'version' => \PKP\db\DAORegistry::getDAO('VersionDAO')->getCurrentVersion()->getVersionString(), 'urls' => $urls, 'keys' => []];
foreach ($urls as $url) {
    $key = 'pluginGallery-' . md5($url);
    if ($op === 'put') {
        $xml = file_get_contents($argv[2]);
        Cache::put($key, $xml, 600);
    } elseif ($op === 'forget') {
        Cache::forget($key);
    }
    $cached = Cache::get($key);
    $out['keys'][$key] = $cached === null ? null : strlen($cached);
}
echo json_encode($out), "\n";
