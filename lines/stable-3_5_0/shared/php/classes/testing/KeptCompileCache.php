<?php

/**
 * @file classes/testing/KeptCompileCache.php
 *
 * Copyright (c) 2026 Simon Fraser University
 * Copyright (c) 2026 John Willinsky
 * Distributed under the GNU GPL v3. For full terms see the file docs/COPYING.
 *
 * @class KeptCompileCache
 *
 * @brief Runs the "Theme" tab's own save inside a build without emptying
 * the install's compile cache.
 *
 * Every save of a "Theme" tab deletes the whole install's compiled
 * templates (cache/t_compile) and stylesheets (cache/*.css), and a page
 * another worker is drawing at that moment answers 500 (U76 A76,
 * pkp-e2e#1292). That is the app's fault, and the tests that press "Save"
 * on the tab keep meeting it. A seed needs none of it: the context it builds
 * has never been drawn, so nothing in the cache is that context's, and the
 * deletion would only break the other workers' pages.
 *
 * during() lends the request a copy of its template manager whose two
 * clearing methods do nothing, and takes out the manager's own
 * `Context::edit` callback, which clears the same cache when the context's
 * theme changes. All else the save does is the app's own code. Both are put
 * back after, whatever the step answered.
 */

namespace PKP\testing;

use APP\core\Application;
use APP\template\TemplateManager;
use PKP\core\Registry;
use PKP\plugins\Hook;
use PKP\template\PKPTemplateManager;

class KeptCompileCache extends TemplateManager
{
    /** Nothing is deleted: see the class comment. */
    public function clearTemplateCache()
    {
    }

    /** Nothing is deleted: see the class comment. */
    public function clearCssCache()
    {
    }

    /**
     * @template T
     *
     * @param callable(): T $fn
     *
     * @return T
     */
    public static function during(callable $fn): mixed
    {
        $own = TemplateManager::getManager(Application::get()->getRequest());
        $copy = self::copyOf($own);
        $hooks = &Hook::getHooks();
        $taken = [];
        foreach ($hooks['Context::edit']['hooks'] ?? [] as $sequence => $callbacks) {
            foreach ($callbacks as $key => $callback) {
                if (self::clearsCache($callback)) {
                    $taken[] = [$sequence, $callback];
                    unset($hooks['Context::edit']['hooks'][$sequence][$key]);
                }
            }
        }
        Registry::set('templateManager', $copy);
        try {
            return $fn();
        } finally {
            Registry::set('templateManager', $own);
            foreach ($taken as [$sequence, $callback]) {
                Hook::add('Context::edit', $callback, $sequence);
            }
        }
    }

    /**
     * The request's template manager as it stands: every property copied,
     * private ones too, so a theme that registers its blocks on it finds
     * the same registries (Eidos's option lists are built from them).
     */
    private static function copyOf(TemplateManager $own): self
    {
        $copy = (new \ReflectionClass(self::class))->newInstanceWithoutConstructor();
        for ($class = new \ReflectionClass(TemplateManager::class); $class !== false; $class = $class->getParentClass()) {
            foreach ($class->getProperties() as $property) {
                if (!$property->isStatic() && $property->isInitialized($own)) {
                    $property->setValue($copy, $property->getValue($own));
                }
            }
        }
        return $copy;
    }

    /** Whether a hook callback is a template manager's clearThemeTemplateCache(). */
    private static function clearsCache(mixed $callback): bool
    {
        if (!$callback instanceof \Closure) {
            return false;
        }
        $function = new \ReflectionFunction($callback);
        return $function->getName() === 'clearThemeTemplateCache' && $function->getClosureThis() instanceof PKPTemplateManager;
    }
}
