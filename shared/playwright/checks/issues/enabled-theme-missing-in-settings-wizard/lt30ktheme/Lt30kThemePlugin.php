<?php
namespace APP\plugins\themes\lt30ktheme;

use PKP\plugins\ThemePlugin;

class Lt30kThemePlugin extends ThemePlugin
{
    public function init()
    {
        $this->setParent('defaultthemeplugin');
    }

    public function getDisplayName()
    {
        return 'lt30k Theme';
    }

    public function getDescription()
    {
        return 'lt30k Theme: built on Default Theme.';
    }
}
