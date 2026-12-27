<?php

/**
 * @file classes/testing/CategorySeeder.php
 *
 * Copyright (c) 2026 Simon Fraser University
 * Copyright (c) 2026 John Willinsky
 * Distributed under the GNU GPL v3. For full terms see the file docs/COPYING.
 *
 * @class CategorySeeder
 *
 * @brief The `categories[]` list of both context endpoints, the bootstrap
 * seed and the scratch context (U10): each entry {path*, title?,
 * description? (U76), children[]?}, a category of Settings › <Journal|Press|Server> ›
 * "Categories", its children the sub-categories added with the entry as
 * their "Parent Category". This is stable-3_5_0's copy (U16): the version's
 * "Add Category" window is the legacy CategoryForm, and each entry is that
 * form's own readInputData(), validate() and execute() on the POST the
 * window's "OK" sends (FormPost), so the rows are the window's: the
 * `categories` row, a `title` and a `description` row for every form
 * language (empty where nothing is typed), and `sortOption` on the choice
 * the "Order of …" list arrives on, its first, "Title (A-Z)". Entries are
 * added in list order, a parent before its children.
 *
 * Their places (a deliberate deviation, parity ledger 2026-12-27). The
 * form's execute() ends in DAO::resequenceCategories(), which numbers the
 * context's categories 1, 2, 3… in whatever order the database returns them
 * and leaves the new one on REALLY_BIG_NUMBER. PostgreSQL returns them in no
 * fixed order: on screen, most fresh contexts of five categories ended with
 * the earlier four mixed. A seed must read the same
 * each time, so addAll() ends by writing the numbers the window leaves when
 * the database returns them as made, where the stored ones differ: list
 * order from 1, the last entry on REALLY_BIG_NUMBER.
 *
 * Not set by an entry: a cover image and "Editorial Assignments"
 * (`users[].categories` ticks those).
 *
 * Parse phase (no writes): the window's refusals are the seed's 400s, a path
 * outside the window's pattern or longer than its box, a path used twice in
 * the context, a third level (the "Parent Category" list offers top-level
 * categories alone; the bootstrap's own list may hold one, $levels), a
 * title with an empty primary-locale value or in a locale the context's
 * forms lack. The title defaults to the path, as the bootstrap always did.
 */

namespace PKP\testing;

use APP\facades\Repo;
use PKP\context\Context;
use PKP\controllers\grid\settings\category\form\CategoryForm;

class CategorySeeder
{
    /** The window's "Path" pattern (CategoryForm's FormValidatorRegExp). */
    public const PATH_REGEX = '/^[a-zA-Z0-9\/._-]+$/';

    /** The "Path" box's length. */
    public const PATH_LENGTH = 32;

    /** Top-level categories and their sub-categories: all the window makes. */
    public const LEVELS = 2;

    /**
     * Read the `categories[]` list of $root into plans (parse phase).
     *
     * @param string[] $formLocales the locales the context's forms carry
     * @param int $levels how deep the list may go; the bootstrap alone asks for more
     *
     * @return array<int, array{specPath: string, path: string, title: array<string, string>, children: array}>
     */
    public static function parse(Spec $root, string $primaryLocale, array $formLocales, int $levels = self::LEVELS): array
    {
        $seen = [];
        return self::parseList($root->childList('categories'), $primaryLocale, $formLocales, $levels, $seen);
    }

    /** @param array<string, string> $seen path → spec key, of every entry read so far */
    private static function parseList(array $specs, string $primaryLocale, array $formLocales, int $levels, array &$seen): array
    {
        $plans = [];
        foreach ($specs as $spec) {
            $plans[] = self::parseOne($spec, $primaryLocale, $formLocales, $levels, $seen);
        }
        return $plans;
    }

    private static function parseOne(Spec $spec, string $primaryLocale, array $formLocales, int $levels, array &$seen): array
    {
        if ($levels < 1) {
            throw new SpecException($spec->path, 'A sub-category holds no categories of its own (the window\'s "Parent Category" list offers top-level categories alone)');
        }
        $path = $spec->require('path');
        if (!is_string($path) || !preg_match(self::PATH_REGEX, $path)) {
            throw new SpecException("{$spec->path}.path", 'A category path holds letters, digits, "/", ".", "_" and "-" only (the "Add Category" window\'s own refusal)');
        }
        if (strlen($path) > self::PATH_LENGTH) {
            throw new SpecException("{$spec->path}.path", 'The window\'s "Path" box takes ' . self::PATH_LENGTH . ' characters at most');
        }
        if (isset($seen[$path])) {
            throw new SpecException("{$spec->path}.path", "The category path \"{$path}\" is already used by {$seen[$path]} (the window refuses a path the context already has)");
        }
        $seen[$path] = $spec->path;

        $title = $spec->localized('title', $primaryLocale) ?? [$primaryLocale => $path];
        foreach ($title as $locale => $value) {
            if (!is_string($value)) {
                throw new SpecException("{$spec->path}.title", 'A category title is a string or a locale map of strings');
            }
            if (!in_array($locale, $formLocales, true)) {
                throw new SpecException("{$spec->path}.title", "The title carries \"{$locale}\", which is not among the context's form locales (" . implode(', ', $formLocales) . ')');
            }
        }
        if (trim($title[$primaryLocale] ?? '') === '') {
            throw new SpecException("{$spec->path}.title", "The title needs a value in the primary locale \"{$primaryLocale}\" (the window's \"Name\" is required)");
        }

        // `description` (U76): the window's "Description", a rich-text box
        // per form language, stored as its editor holds typed text, wrapped
        // in a paragraph ("<p>…</p>"); a value starting with "<" is stored
        // as given. Without it the window posts the box empty.
        $description = null;
        if ($spec->has('description')) {
            $raw = $spec->get('description');
            $description = is_array($raw) ? $raw : [$primaryLocale => $raw];
            if ($description === [] || array_is_list($description)) {
                throw new SpecException("{$spec->path}.description", 'A category description is a string (the primary locale\'s box) or a locale map');
            }
            foreach ($description as $locale => $text) {
                if (!is_string($text) || trim($text) === '') {
                    throw new SpecException("{$spec->path}.description.{$locale}", 'A category description is non-empty text (an empty box is the key left out)');
                }
                if (!in_array($locale, $formLocales, true)) {
                    throw new SpecException("{$spec->path}.description", "The description carries \"{$locale}\", which is not among the context's form locales (" . implode(', ', $formLocales) . ')');
                }
                $description[$locale] = str_starts_with(ltrim($text), '<') ? $text : "<p>{$text}</p>";
            }
        }

        return [
            'specPath' => $spec->path,
            'path' => $path,
            'title' => $title,
            'description' => $description,
            'children' => self::parseList($spec->childList('children'), $primaryLocale, $formLocales, $levels - 1, $seen),
        ];
    }

    /**
     * Every path of the parsed plans, children included, for the keys that
     * name a category of the same request (`users[].categories`).
     *
     * @return string[]
     */
    public static function paths(array $plans): array
    {
        $paths = [];
        foreach ($plans as $plan) {
            array_push($paths, $plan['path'], ...self::paths($plan['children']));
        }
        return $paths;
    }

    /**
     * Create the planned categories in list order, depth first, then settle
     * their places (the class comment). Returns every created category as
     * {id, path, parentId}, in the order made.
     *
     * @return array<int, array{id: int, path: string, parentId: ?int}>
     */
    public static function addAll(Context $context, array $plans): array
    {
        $created = [];
        $restore = ContextFactory::forceRequestContext($context);
        try {
            foreach ($plans as $plan) {
                array_push($created, ...self::add($context, $plan, null));
            }
        } finally {
            $restore();
        }
        $last = count($created) - 1;
        foreach ($created as $i => ['id' => $id]) {
            $place = $i === $last ? REALLY_BIG_NUMBER : $i + 1;
            $category = Repo::category()->get($id, $context->getId());
            if ((int) $category->getSequence() !== $place) {
                Repo::category()->edit($category, ['sequence' => $place]);
            }
        }
        return $created;
    }

    /** "Add Category", the boxes filled, "OK", for one entry and then its children. */
    private static function add(Context $context, array $plan, ?int $parentId): array
    {
        $formLocales = (array) $context->getSupportedFormLocales();
        $posted = fn (?array $typed) => array_merge(array_fill_keys($formLocales, ''), $typed ?? []);
        $category = FormPost::run(new CategoryForm($context->getId()), [
            'name' => $posted($plan['title']),
            'parentId' => (string) $parentId,
            'path' => $plan['path'],
            'description' => $posted($plan['description']),
            'sortOption' => array_key_first(Repo::submission()->getSortSelectOptions()),
            'temporaryFileId' => '',
        ], $plan['specPath'], 'The "Add Category" window would refuse the entry');
        $categoryId = (int) $category->getId();

        $created = [['id' => $categoryId, 'path' => $plan['path'], 'parentId' => $parentId]];
        foreach ($plan['children'] as $childPlan) {
            array_push($created, ...self::add($context, $childPlan, $categoryId));
        }
        return $created;
    }
}
