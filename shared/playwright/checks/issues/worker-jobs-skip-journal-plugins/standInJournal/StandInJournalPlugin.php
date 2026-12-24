<?php

/**
 * @file plugins/generic/standInJournal/StandInJournalPlugin.php
 *
 * @class StandInJournalPlugin
 *
 * @brief A plugin a journal, press or server switches on, for tests (pkp/pkp-lib#9345). It adds
 *   its hooks in register() when it is enabled for the context being loaded, as PKP's own
 *   plugins do:
 *   - every email's subject starts with "[stand-in]" (3.4 and later)
 *   - 3.4 and 3.5: a search plugin's two hooks. It keeps an index of its own, the items whose
 *     metadata the application indexed, and answers a search for "standinindex" from it.
 *   For a test install only.
 */

namespace APP\plugins\generic\standInJournal;

use APP\core\Application;
use PKP\plugins\GenericPlugin;
use PKP\plugins\Hook;

class StandInJournalPlugin extends GenericPlugin
{
    public const MARK = '[stand-in]';
    public const WORD = 'standinindex';
    public const INDEX_HOOKS = [
        'ojs2' => 'ArticleSearchIndex::articleMetadataChanged',
        'omp' => 'MonographSearchIndex::monographMetadataChanged',
        'ops' => 'PreprintSearchIndex::preprintMetadataChanged',
    ];

    public function getDisplayName(): string
    {
        return 'Stand-in Journal Plugin';
    }

    public function getDescription(): string
    {
        return 'For tests: marks the subject of every email, and on 3.5 keeps a search index of its own.';
    }

    public function register($category, $path, $mainContextId = null): bool
    {
        $success = parent::register($category, $path, $mainContextId);
        if ($success && $this->getEnabled($mainContextId)) {
            Hook::add('Mailable::build', $this->markSubject(...));
            // main has no search hooks (it would refuse them): there the search engine is a driver
            if (class_exists('PKP\search\SubmissionSearch') && method_exists('PKP\search\SubmissionSearch', 'retrieveResults')) {
                Hook::add(self::INDEX_HOOKS[Application::get()->getName()], $this->indexItem(...));
                Hook::add('SubmissionSearch::retrieveResults', $this->search(...));
            }
        }
        return $success;
    }

    public function markSubject(string $hookName, $mailable): bool
    {
        $mailable->subject(self::MARK . ' ' . $mailable->subject);
        return Hook::CONTINUE;
    }

    public function indexItem(string $hookName, array $args): bool
    {
        [$submission] = $args;
        $contextId = $submission->getData('contextId');
        $ids = $this->getSetting($contextId, 'indexed') ?: [];
        $this->updateSetting($contextId, 'indexed', array_values(array_unique([...$ids, $submission->getId()])), 'object');
        return Hook::CONTINUE;
    }

    public function search(string $hookName, array $args): bool
    {
        $context = $args[0];
        if (!$context || !in_array(self::WORD, array_map(fn ($words) => trim((string) $words), $args[1]))) {
            return Hook::CONTINUE;
        }
        $ids = $this->getSetting($context->getId(), 'indexed') ?: [];
        $args[9] = count($ids);
        $args[11] = $ids;
        return Hook::ABORT;
    }
}
