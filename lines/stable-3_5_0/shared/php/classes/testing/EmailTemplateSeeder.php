<?php

/**
 * @file classes/testing/EmailTemplateSeeder.php
 *
 * Copyright (c) 2026 Simon Fraser University
 * Copyright (c) 2026 John Willinsky
 * Distributed under the GNU GPL v3. For full terms see the file docs/COPYING.
 *
 * @class EmailTemplateSeeder
 *
 * @brief Test harness only. The context scenario's `emailTemplates[]` (U35):
 * templates a manager adds to an email on "Manage Emails" (Settings ›
 * Workflow › "Emails" › "Add and edit templates"): the email's "Edit", then
 * "Add Template", "Name", "Subject", "Body", "Save". Each entry is the
 * window's POST emailTemplates body, saved by PKPEmailTemplateController::add
 * itself (ApiCall), so its validation, its generated key and its hooks are
 * the screen's. An email's added templates are what the lists of predefined
 * messages offer beside the installed ones: for the "Discussion (…)" emails
 * those of "Assign Participant", "Notify" and "Add discussion".
 */

namespace PKP\testing;

use APP\core\Application;
use APP\facades\Repo;
use Illuminate\Http\Request;
use PKP\API\v1\emailTemplates\PKPEmailTemplateController;
use PKP\context\Context;
use PKP\mail\traits\Configurable;

class EmailTemplateSeeder
{
    /** The window's three boxes, each one box per form language. */
    protected const BOXES = ['name' => 'Name', 'subject' => 'Subject', 'body' => 'Body'];

    /** The "Name" box's limit (the emailTemplate schema's max:255). */
    protected const NAME_LENGTH = 255;

    /**
     * Parse phase, no writes: the `emailTemplates[]` entries in the order
     * given. What the window refuses is refused here, before the context
     * exists: a box empty in the primary language, a language the context's
     * forms do not have, a name over the limit. `alternateTo` is the key of
     * an email of this app whose window has "Add Template"; a one-template
     * email opens its text at once and offers no such button.
     *
     * @param string[] $formLocales the new context's form languages
     *
     * @return array<int, array{path: string, alternateTo: string, boxes: array<string, array<string, string>>}>
     */
    public static function parse(Spec $root, string $primaryLocale, array $formLocales): array
    {
        $plans = [];
        foreach ($root->childList('emailTemplates') as $spec) {
            $alternateTo = $spec->require('alternateTo');
            $keys = self::emailKeys();
            if (!is_string($alternateTo) || !in_array($alternateTo, $keys, true)) {
                throw new SpecException("{$spec->path}.alternateTo", 'alternateTo must be the template key of an email whose "Manage Emails" window has "Add Template". This app\'s keys: ' . implode(', ', $keys));
            }
            $boxes = [];
            foreach (self::BOXES as $key => $label) {
                $spec->require($key);
                $value = $spec->localized($key, $primaryLocale);
                foreach ($value as $locale => $text) {
                    if (!in_array($locale, $formLocales, true)) {
                        throw new SpecException("{$spec->path}.{$key}", "{$key} has a text for \"{$locale}\", which is not among the context's form languages: " . implode(', ', $formLocales));
                    }
                    if (!is_string($text)) {
                        throw new SpecException("{$spec->path}.{$key}", "{$key} must be a string or a locale map of strings (the \"{$label}\" box)");
                    }
                    if ($key === 'name' && mb_strlen($text) > self::NAME_LENGTH) {
                        throw new SpecException("{$spec->path}.name", 'name must be at most ' . self::NAME_LENGTH . ' characters (the "Name" box)');
                    }
                    // The "Body" box is a rich-text editor, which posts a
                    // paragraph for plain typed text; markup is kept.
                    if ($key === 'body' && trim($text) !== '' && !str_starts_with(ltrim($text), '<')) {
                        $value[$locale] = "<p>{$text}</p>";
                    }
                }
                if (trim($value[$primaryLocale] ?? '') === '') {
                    throw new SpecException("{$spec->path}.{$key}", "{$key} must not be empty in the primary language (the \"{$label}\" box)");
                }
                $boxes[$key] = $value;
            }
            $plans[] = ['path' => $spec->path, 'alternateTo' => $alternateTo, 'boxes' => $boxes];
        }
        return $plans;
    }

    /**
     * Execute phase: "Add Template" › "Save" per entry, with the router's
     * context on the context, as the window's request has it. Returns the
     * response entries in the order seeded; `key` is the one the
     * application generated.
     *
     * @return array<int, array{id: int, key: string, alternateTo: string, name: string}>
     */
    public static function execute(Context $context, array $plans): array
    {
        if ($plans === []) {
            return [];
        }
        $context = Application::getContextDAO()->getById($context->getId());
        $primaryLocale = $context->getPrimaryLocale();
        $added = [];
        $restore = ContextFactory::forceRequestContext($context);
        try {
            foreach ($plans as $plan) {
                $body = ['alternateTo' => $plan['alternateTo']];
                foreach ($plan['boxes'] as $key => $value) {
                    // The window posts every form language's box, the
                    // untouched ones empty.
                    $body[$key] = $value + array_fill_keys((array) $context->getSupportedFormLocales(), '');
                }
                $request = ApiCall::request(Request::class, 'POST', $body, [], $plan['path'], 'The template window\'s "Save" would be refused');
                $saved = ApiCall::answer(ApiCall::controller(PKPEmailTemplateController::class)->add($request), $plan['path'], 'The template window\'s "Save" was refused');
                $added[] = ['id' => (int) $saved['id'], 'key' => (string) $saved['key'], 'alternateTo' => $plan['alternateTo'], 'name' => $plan['boxes']['name'][$primaryLocale]];
            }
        } finally {
            $restore();
        }
        return $added;
    }

    /**
     * The template keys of the emails "Manage Emails" lists whose window
     * takes further templates, in this app.
     *
     * @return string[]
     */
    protected static function emailKeys(): array
    {
        return Repo::mailable()->map()
            ->filter(fn (string $class) => in_array(Configurable::class, class_uses_recursive($class), true) && $class::getSupportsTemplates())
            ->map(fn (string $class) => $class::getEmailTemplateKey())
            ->unique()
            ->sort()
            ->values()
            ->all();
    }
}
