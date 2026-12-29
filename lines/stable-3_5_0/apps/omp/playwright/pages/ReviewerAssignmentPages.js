// @ts-check
/**
 * @file playwright/pages/ReviewerAssignmentPages.js
 *
 * App-local helpers for the OMP Reviewer assignment & management suite (U27).
 * The Reviewers panel is the Vue ReviewerManager ([data-cy="reviewer-manager"])
 * inside the workflow side modal; every window it opens but "Log Response" is
 * a legacy jQuery form stacked above it (topModal). The editor's window on
 * one review ("Read Review", "Review Details") is the shared
 * `ReadReviewWindow` (`shared/playwright/pages/ReadReviewPages.js`).
 * "Unassign Reviewer" and "Cancel Reviewer" are one form,
 * `form#unassignReviewerForm`.
 *
 * Date entry is a calendar pick where the calendar is reachable: pickDate()
 * drives the jQuery UI datepicker the way a user does and verifies the
 * hidden altField received the ISO date. In a window whose calendar is
 * hidden from screen readers (the second due-date window on a page,
 * register finding A54) typeDate() types the date as YYYY-MM-DD into the
 * box, which the spec's Fields say the box takes.
 */
const {expect} = require('../support/fixtures.js');
const {topModal} = require('./ReviewStagePages.js');
const {
    waitForJQueryIdle,
    waitForLegacyFormSettled,
} = require('../../../../shared/playwright/support/legacy.js');
const {waitForEditorReady, editorIdOf} = require('../../../../shared/playwright/support/richtext.js');
const {ReviewWizardPage} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const fs = require('fs');

/** The Reviewers panel of a workflow modal. */
function reviewerPanel(modal) {
    return modal.locator('[data-cy="reviewer-manager"]');
}

/** A reviewer row identified by the reviewer's display name. */
function reviewerRow(modal, name) {
    return reviewerPanel(modal).getByRole('row').filter({hasText: name});
}

/**
 * Open a row's "More Actions" menu (portals to the document root), past the
 * close slot of a window closed just before.
 */
async function openRowMenu(page, row) {
    await pastWindowCloseSlot(page);
    await row.getByRole('button', {name: 'More Actions'}).click();
    return page.getByRole('menu').last();
}

/**
 * Open the Add Reviewer window from the Reviewers panel. The opening list
 * arrives server-preloaded (no XHR — only searches fetch), so readiness is
 * the "Locate a Reviewer" panel with its search box.
 */
async function openAddReviewer(page, modal) {
    await pastWindowCloseSlot(page);
    await reviewerPanel(modal)
        .getByRole('button', {name: 'Add Reviewer', exact: true})
        .click();
    const addModal = topModal(page);
    await expect(
        addModal.getByRole('heading', {name: 'Locate a Reviewer'})
    ).toBeVisible({timeout: 20_000});
    await expect(addModal.getByRole('searchbox').first()).toBeVisible();
    return addModal;
}

/**
 * Search the Add Reviewer list. It filters a moment after the last key
 * goes up in the box (`fill()` raises none, so a key that types nothing
 * follows it); the list's own filtered response bounds presence AND
 * absence assertions after this call (PRINCIPLES M4). A box that already
 * holds the phrase is emptied first, since an unchanged box asks nothing.
 */
async function searchReviewerList(page, addModal, phrase) {
    const box = addModal.getByRole('searchbox').first();
    const listedFor = (wanted) =>
        page.waitForResponse(
            (r) =>
                r.url().includes('users/reviewers') &&
                (new URL(r.url()).searchParams.get('searchPhrase') || '') === wanted
        );
    if ((await box.inputValue()) === phrase) {
        const emptied = listedFor('');
        await box.fill('');
        await box.press('End');
        await emptied;
    }
    const settled = listedFor(phrase);
    await box.fill(phrase);
    await box.press('End');
    await settled;
}

/** A reviewer entry in the Add Reviewer list, by display name. */
function reviewerListEntry(addModal, name) {
    return addModal.locator('.listPanel__item').filter({hasText: name});
}

/**
 * The entry's select control. Its accessible name is "Select {full name}"
 * (aria-label overrides the visible "Select Reviewer" text).
 */
function selectButton(entry) {
    return entry.getByRole('button', {name: /^Select /});
}

/**
 * Select a reviewer from the (already searched) list and wait for the
 * request form below — its prefilled letter included — to be ready to
 * submit (an AJAX-loading TinyMCE letter fails server-side if submitted
 * too early: locator pitfall "AJAX-loaded email templates").
 */
async function selectReviewerAndAwaitForm(page, addModal, name) {
    await awaitLetterEditorReady(page);
    await selectButton(reviewerListEntry(addModal, name)).click();
    await awaitRequestFormReady(page, addModal);
}

/**
 * Wait for the Add Reviewer window's request-letter editor (TinyMCE on the
 * hidden `personalMessage` textarea) to be initialized. The selection
 * handler prefills the letter through the editor's API, so a Select or
 * Reassign clicked earlier silently loses the prefill (patterns.md
 * "Reviewer-select copies the email template into TinyMCE client-side");
 * a search's own round trip used to mask the race, an unsearched pick
 * (a later round's "Reassign") does not.
 */
async function awaitLetterEditorReady(page) {
    await page.waitForFunction(() => {
        const textarea = document.querySelector(
            '#reviewerFormFooter textarea[name="personalMessage"]'
        );
        // eslint-disable-next-line no-undef
        const mce = window.tinyMCE || window.tinymce;
        return !!(textarea && mce?.get(textarea.id)?.initialized);
    }, undefined, {timeout: 30_000});
}

/** Wait for the shared request form (letter + date pickers) to be live. */
async function awaitRequestFormReady(page, addModal) {
    await expect(
        addModal.getByRole('button', {name: 'Add Reviewer', exact: true})
    ).toBeVisible({timeout: 20_000});
    // The letter is AJAX-fetched into TinyMCE; wait for a non-empty body
    // (30 s, as the OJS helper does: under full-suite load the fetch can
    // take longer than 20 s).
    const letter = page
        .frameLocator('iframe[id^="personalMessage"]')
        .last()
        .locator('body');
    await expect(letter).toContainText(/\w/, {timeout: 30_000});
    // The FormHandler renamed the visible date inputs (init complete).
    await expect(
        addModal.locator('input[name="responseDueDate-removed"]')
    ).toBeAttached({timeout: 10_000});
    // The footer's "Files To Be Reviewed" grid and its warning move the
    // form's buttons until they have landed (a press between is lost).
    await waitForLegacyFormSettled(page, addModal);
}

/**
 * Add a reviewer to the open round through the "Add Reviewer" window:
 * search the list by name, select the entry, wait for the request letter to
 * settle (app-changes row 4: OMP answers 500 when the letter editor has not
 * initialised), press the footer's "Add Reviewer" and wait for the row. The
 * window's "Files To Be Reviewed" boxes arrive ticked, so every file already
 * in the round's "Files for Review" list is granted to the reviewer.
 */
async function addReviewerFromList(page, modal, {search, name}) {
    const addModal = await openAddReviewer(page, modal);
    await searchReviewerList(page, addModal, search);
    await selectReviewerAndAwaitForm(page, addModal, name);
    await addModal.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
    const row = reviewerRow(modal, name);
    await expect(row).toBeVisible({timeout: 20_000});
    await expect(row).toContainText('Request Sent');
    return row;
}

/**
 * Open the reviewer row's "Edit" window (More Actions › Edit,
 * form#editReviewForm) and return it, settled on its "Review Type" group.
 */
async function openEditReview(page, row) {
    const menu = await openRowMenu(page, row);
    await menu.getByRole('menuitem', {name: 'Edit', exact: true}).click();
    const editModal = topModal(page);
    await expect(editModal.getByText('Review Type')).toBeVisible({timeout: 20_000});
    // Its "Files To Be Reviewed" grid lands above "OK" after the form.
    await waitForLegacyFormSettled(page, editModal);
    return editModal;
}

/**
 * Grant one of the round's review files to a reviewer: the Edit window's
 * "Files To Be Reviewed" box for `fileName` is ticked (a file added after
 * the assignment arrives unticked) and "OK" saves. The window closes on
 * success; the reviewer's wizard then lists the file.
 */
async function grantFileToReviewer(page, row, fileName) {
    const editModal = await openEditReview(page, row);
    await expect(editReviewFileBox(editModal, fileName)).toBeVisible({timeout: 20_000});
    await setEditReviewFile(editModal, fileName, true);
    await editModal.getByRole('button', {name: 'OK', exact: true}).click();
    await expect(editModal.getByText('Review Type')).toBeHidden({timeout: 20_000});
}

/**
 * The "Files To Be Reviewed" checkbox of one file in an Edit window.
 *
 * @param {import('@playwright/test').Locator} editModal from openEditReview
 * @param {string} fileName the listed file name
 */
function editReviewFileBox(editModal, fileName) {
    return editModal
        .getByRole('row')
        .filter({hasText: fileName})
        .locator('input[type="checkbox"]')
        .first();
}

/**
 * Tick or untick one file in an Edit window's "Files To Be Reviewed" grid,
 * and return once the window has stopped moving. Every change slides the
 * "No Files Selected" warning, which sits above the grid, in or out over
 * 250 ms (a jQuery animation the harness does not stop), and the grid
 * itself lands after the form: a press while a box is still to move, or
 * moving, loses its button-up and the box keeps its state ("Clicking the
 * checkbox did not change its state", the box left focused; U27 S6, U28 S4,
 * `.reports/flake-0930/u27s6/diagnosis.md`). So the press waits for the
 * window to settle, and so does the next read or press after it.
 *
 * @param {import('@playwright/test').Locator} editModal from openEditReview
 * @param {string} fileName the listed file name
 * @param {boolean} checked the state wanted
 */
async function setEditReviewFile(editModal, fileName, checked) {
    const page = editModal.page();
    await waitForLegacyFormSettled(page, editModal);
    await editReviewFileBox(editModal, fileName).setChecked(checked);
    await waitForLegacyFormSettled(page, editModal);
}

/** Local-time ISO date (yyyy-mm-dd) — toISOString() would shift timezones. */
function isoDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

/** Today plus n days, local time. */
function daysFromNow(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d;
}

/**
 * Calendar-pick a date into an fbv datepicker field (scope = the legacy
 * form/modal containing it). Verifies the hidden altField holds the ISO
 * date afterwards — the value the form will actually submit.
 */
async function pickDate(page, scope, fieldName, date) {
    const input = scope.locator(`input[name="${fieldName}-removed"]`).first();
    await input.click();
    const dp = page.locator('#ui-datepicker-div');
    await expect(dp).toBeVisible({timeout: 10_000});
    await dp
        .locator('select.ui-datepicker-year')
        .selectOption(String(date.getFullYear()));
    await dp
        .locator('select.ui-datepicker-month')
        .selectOption(String(date.getMonth()));
    // Bounded: a calendar the window's overlay covers never takes the
    // click, and the default wait would eat the whole test timeout.
    await dp
        .getByRole('link', {name: String(date.getDate()), exact: true})
        .first()
        .click({timeout: 20_000});
    await expect(
        scope.locator(`input[type="hidden"][name="${fieldName}"]`).first()
    ).toHaveValue(isoDate(date));
}

/**
 * Type a date as YYYY-MM-DD into an fbv datepicker field's visible box
 * (scope = the legacy form/modal containing it) and leave the box with Tab,
 * so the form's change tracking sees it (the form notices a change on
 * blur). Verifies the hidden altField holds the typed date afterwards.
 */
async function typeDate(scope, fieldName, date) {
    const box = scope.locator(`input[name="${fieldName}-removed"]`).first();
    await box.click();
    await box.press('ControlOrMeta+a');
    await box.pressSequentially(isoDate(date), {delay: 20});
    await box.press('Tab');
    await expect(box).toHaveValue(isoDate(date));
    await expect(dateAltField(scope, fieldName)).toHaveValue(isoDate(date));
}

/** The hidden (submitted) value of a datepicker field. */
function dateAltField(scope, fieldName) {
    return scope.locator(`input[type="hidden"][name="${fieldName}"]`).first();
}

/**
 * Complete a review as the signed-in reviewer, filling the shared
 * ("For author and editor") comment and, optionally, the editor-only one.
 * Adapted from the U26 helper; the extra field is this feature's Rule 14.
 * `files` names in-memory files uploaded under step 3's "Reviewer Files"
 * before the submit.
 */
async function completeReview(
    page,
    contextPath,
    submissionId,
    {comment, privateComment = null, files = []}
) {
    await page.goto(
        `/index.php/${contextPath}/en/reviewer/submission/${submissionId}`
    );
    const acceptButton = page.getByRole('button', {
        name: /Accept Review, Continue to Step #2/,
    });
    const saveContinue = page.getByRole('button', {name: 'Save and continue'});
    await expect(acceptButton.or(saveContinue).first()).toBeVisible({
        timeout: 20_000,
    });
    // "Review Files" arrives after the step and pushes the button down: a
    // press across that is lost (ReviewWizardPage.expectStep).
    await waitForLegacyFormSettled(page, page.locator('#reviewStep1Form'));
    if (await acceptButton.count()) {
        const consent = page.locator(
            'input[type="checkbox"][name="privacyConsent"]'
        );
        if (await consent.count()) {
            await consent.check();
        }
        await acceptButton.click();
    } else {
        await saveContinue.click();
    }
    await page.getByRole('button', {name: 'Continue to Step #3'}).click();
    if (files.length) {
        // Step 3's "Reviewer Files" uploads, each through the reviewer's own
        // three-step upload window, before the comments are typed.
        const wizard = new ReviewWizardPage(page, contextPath, {privateBoxLabel: 'For editor only'});
        await wizard.expectStep(3);
        await wizard.expectReviewerFilesSettled();
        for (const name of files) {
            await wizard.uploadReviewerFile(name);
        }
    }
    const fillRichText = async (frameSelector, text) => {
        const iframe = page.locator(frameSelector).first();
        const body = iframe.contentFrame().locator('body');
        await expect(body).toBeVisible({timeout: 20_000});
        // The box is editable before its editor has fetched its content
        // style sheets, whose arrival loads the empty start value over
        // what was typed: the read-back passes, the review is submitted
        // without the comment, and the review window leaves the comment out
        // (patterns.md "UI realities", the TinyMCE entry). So type only
        // once the editor reports `initialized`.
        await waitForEditorReady(page, await editorIdOf(iframe));
        // Click in and blur after so TinyMCE syncs its backing textarea.
        await body.click();
        await body.fill(text);
        await expect(body).toContainText(text);
    };
    await fillRichText('iframe[id^="comments-"]', comment);
    if (privateComment) {
        await fillRichText('iframe[id^="commentsPrivate-"]', privateComment);
    }
    await page.getByRole('heading', {name: /^Review:/}).first().click();
    // The step's file lists and discussions push the button down as they arrive.
    await waitForLegacyFormSettled(page, page.locator('#reviewStep3Form'));
    await page.getByRole('button', {name: 'Submit Review'}).click();
    await expect(
        page.getByText('Are you sure you want to submit this review?')
    ).toBeVisible({timeout: 10_000});
    await page.getByRole('button', {name: 'OK'}).click();
    await expect(page.getByText('Review Submitted')).toBeVisible({
        timeout: 30_000,
    });
}

/**
 * Wait for a legacy modal's TinyMCE message body to be non-empty before
 * submitting (locator pitfall "AJAX-loaded email templates"). idPrefix is
 * 'personalMessage' (add/unassign/reinstate/resend) or 'message'
 * (thank/reminder/email).
 */
async function awaitTinyMce(page, idPrefix) {
    const body = page
        .frameLocator(`iframe[id^="${idPrefix}"]`)
        .last()
        .locator('body');
    await expect(body).toContainText(/\w/, {timeout: 20_000});
}

/** One entry of an open row menu, by its exact label. */
function menuEntry(menu, name) {
    return menu.getByRole('menuitem', {name, exact: true});
}

/** Every entry of an open row menu, in screen order (Rule 3's order). */
function menuEntries(menu) {
    return menu.getByRole('menuitem');
}

/**
 * The "Submission Authors" box above the Add Reviewer list
 * (`AdvancedSearchReviewerContainer`): each author row bolds the name
 * (`<strong>`) beside its affiliations (Rule 6).
 */
function authorList(addModal) {
    return addModal.locator('.pkpAdvancedSearchReviewerContainer');
}

/** The bold name of one author row in the box above the list. */
function authorName(addModal, name) {
    return authorList(addModal).locator('li.author_row strong').filter({hasText: name});
}

/**
 * Open the list's "Filters" sidebar (its header button toggles it; the
 * sidebar is closed on arrival) and return it, settled on its heading.
 */
async function openFiltersSidebar(addModal) {
    const sidebar = addModal.locator('.listPanel__sidebar');
    if (!(await sidebar.count())) {
        await addModal.getByRole('button', {name: 'Filters', exact: true}).click();
    }
    await expect(sidebar.getByRole('heading', {name: 'Filters'})).toBeVisible({
        timeout: 10_000,
    });
    return sidebar;
}

/** One slider filter of the sidebar, by its title (Rule 6). */
function filterSlider(sidebar, title) {
    return sidebar.locator('.pkpFilter--slider').filter({hasText: title});
}

/** The range input of a slider filter (disabled until enabled). */
function filterSliderInput(slider) {
    return slider.locator('input[type="range"]');
}

/**
 * The enable button beside a slider filter; its accessible name is
 * "Add filter: {title}" (the visible glyph is decorative), and it turns
 * into "Clear filter: {title}" once pressed.
 */
function filterEnableButton(slider, title) {
    return slider.getByRole('button', {name: `Add filter: ${title}`});
}

/** The clear button of an enabled slider filter ("Clear filter: {title}"). */
function filterClearButton(slider, title) {
    return slider.getByRole('button', {name: `Clear filter: ${title}`});
}

/** Every entry of the Add Reviewer list (one page of it). */
function listEntries(addModal) {
    return addModal.locator('.listPanel__item');
}

/** The list's pagination bar (`nav` named "View additional pages"). */
function paginationBar(addModal) {
    return addModal.getByRole('navigation', {name: 'View additional pages'});
}

/**
 * The "No Files Selected" warning of an Add or Edit window
 * (`#noFilesWarning`, shown once the "Files To Be Reviewed" grid has loaded
 * with nothing ticked).
 */
function noFilesWarning(scope) {
    return scope.locator('#noFilesWarning').getByText('No Files Selected');
}

/** The "Files To Be Reviewed" grid of an Add or Edit window. */
function filesToBeReviewedGrid(scope) {
    return scope.locator('#limitReviewFilesGrid');
}

/**
 * Open the "Files To Be Reviewed" part of the Add Reviewer window's request
 * form, which starts folded, and return its grid. The fold's link tells its
 * state ("Close File Selection" once open): the folded grid is only clipped
 * to no height, so a visibility read of the grid passes on both.
 */
async function openFilesToBeReviewed(page, addModal) {
    const fold = addModal.locator('#filesAccordian');
    await fold.getByRole('link', {name: 'Files To Be Reviewed'}).click();
    await expect(fold.getByRole('link', {name: 'Close File Selection'})).toBeVisible();
    await waitForLegacyFormSettled(page, addModal);
    return filesToBeReviewedGrid(addModal);
}

/**
 * Leave the Add Reviewer window's request form with its "Cancel" (a legacy
 * form's link, patterns.md pitfall 7) and wait for the window to go.
 */
async function cancelAddReviewer(page, addModal) {
    await waitForLegacyFormSettled(page, addModal);
    await addModal.getByRole('link', {name: 'Cancel', exact: true}).click();
    await expect(page.getByRole('dialog', {name: 'Add Reviewer', exact: true})).toHaveCount(0, {timeout: 20_000});
}

/** A "Review Type" radio of an Add or Edit window, by its exact label. */
function reviewTypeRadio(scope, label) {
    return scope.getByRole('radio', {name: label, exact: true});
}

/**
 * Press the row's "Send Reminder" button and return the "Review Reminder"
 * window, settled on its "Review Schedule" group with the message loaded
 * (TinyMCE `message`). Callers press "Send Reminder" in the window.
 */
async function openReminder(page, row) {
    await pastWindowCloseSlot(page);
    await row.getByRole('button', {name: 'Send Reminder', exact: true}).click();
    const reminderModal = topModal(page);
    await expect(reminderModal.getByText('Review Schedule')).toBeVisible({
        timeout: 20_000,
    });
    await awaitTinyMce(page, 'message');
    return reminderModal;
}

/**
 * Press the row's "Revert Decision" and confirm the "Unconsider this
 * Review" dialog (Rule 16). Callers read the row's new state afterwards.
 */
async function revertDecision(page, row) {
    await row.getByRole('button', {name: 'Revert Decision'}).click();
    const dialog = page
        .getByRole('dialog')
        .filter({hasText: 'Unconsider this Review'});
    await expect(dialog).toBeVisible({timeout: 10_000});
    await dialog.getByRole('button', {name: 'OK'}).click();
    await expect(dialog).toBeHidden({timeout: 10_000});
}

/**
 * Close an open row menu without touching the workflow dialog underneath
 * (Escape would close that too — locator pitfall 7): the row's own "More
 * Actions" button toggles the menu shut.
 */
async function closeRowMenu(page, row, menu) {
    await row.getByRole('button', {name: 'More Actions'}).click();
    await expect(menu).toBeHidden();
}

/** The Reviewers panel's column headers (Rule 1), by exact label. */
function columnHeader(modal, name) {
    return reviewerPanel(modal).getByRole('columnheader', {name, exact: true});
}

/**
 * The status cell's title line (`ReviewerManagerCellStatusInfo`): the bold
 * span carrying the state's label; an overdue state adds `text-negative`
 * (the red), a declined or cancelled one a `title` tooltip.
 */
function statusTitle(row, text) {
    return row.locator('span.text-base-bold').filter({hasText: text});
}

/**
 * The toasts on screen (`.pkpNotification`, the app's notification stack;
 * a dismissed or expired one lingers hidden in the DOM, so only visible
 * ones count).
 */
function toasts(page) {
    return page.locator('.pkpNotification:visible');
}

/**
 * Open the row's "Editorial Notes" window (More Actions › Editorial Notes,
 * form#reviewerGossipForm) and return it, settled on its guidance sentence.
 */
async function openEditorialNotes(page, row) {
    const menu = await openRowMenu(page, row);
    await menuEntry(menu, 'Editorial Notes').click();
    const notesModal = topModal(page);
    await expect(
        notesModal.getByText(/Record notes about this reviewer/)
    ).toBeVisible({timeout: 20_000});
    return notesModal;
}

/**
 * Close a legacy (FBV) window through its header "Close" control (its
 * bottom "Cancel" is an `<a>` link and posts a cancel on some forms; the
 * header control only closes). `[data-cy="active-modal"]` marks the top
 * window only, so the close resolves once the workflow modal's own
 * heading is the active one again.
 */
async function closeLegacyWindow(page, modal) {
    await modal.getByRole('button', {name: 'Close', exact: true}).click();
    await expect(
        page
            .locator('[data-cy="active-modal"]')
            .getByRole('heading', {name: /^Workflow:/})
            .first()
    ).toBeVisible({timeout: 20_000});
}

/**
 * Open the submission's Activity Log (the workflow header's "Activity Log"
 * button; a legacy grid in a dialog) and return the dialog, settled on its
 * table.
 */
async function openActivityLog(page) {
    await pastWindowCloseSlot(page);
    // Bounded: a review window left open covers the header, and the
    // default wait would eat the whole test timeout.
    await page
        .getByRole('button', {name: 'Activity Log', exact: true})
        .click({timeout: 20_000});
    const log = page.getByRole('dialog', {name: /Activity Log/});
    await expect(log.getByRole('table').first()).toBeVisible({timeout: 30_000});
    return log;
}

/** The newest activity-log row carrying `text`. */
function activityLogRow(log, text) {
    return log.getByRole('row').filter({hasText: text}).first();
}

/** The "Search By Name" autocomplete input of the Enroll Existing User form. */
function enrollSearchBox(addModal) {
    return addModal.locator('[id^="userId_container"] input[type="text"]').first();
}

/**
 * Type a name into the enroll autocomplete and wait for its own response
 * (`get-users-not-assigned-as-reviewers`), the bound for presence and
 * absence reads alike; returns the suggestion list.
 */
async function enrollAutocomplete(page, addModal, phrase) {
    const box = enrollSearchBox(addModal);
    await box.fill('');
    const answered = page.waitForResponse((r) =>
        r.url().includes('get-users-not-assigned-as-reviewers')
    );
    await box.pressSequentially(phrase, {delay: 20});
    await answered;
    return page.locator('.ui-autocomplete');
}

/** The "Review Form" select of an Add or Edit window (Rule 10). */
function reviewFormSelect(scope) {
    return scope.locator('select[name="reviewFormId"]');
}

/** The selected entry of an Add or Edit window's "Review Form" list. */
function reviewFormSelected(scope) {
    return reviewFormSelect(scope).locator('option:checked');
}

/**
 * Close a row's "Edit" window without saving: its "Cancel" (a legacy
 * form's link, patterns.md pitfall 7). Waits for the window's "Review
 * Type" group to go and the workflow heading to be back.
 */
async function cancelEditReview(page, editModal) {
    await editModal.getByRole('link', {name: 'Cancel', exact: true}).click();
    await expect(editModal.getByText('Review Type')).toBeHidden({timeout: 20_000});
    await expect(
        page.locator('[data-cy="active-modal"]').getByRole('heading', {name: /^Workflow:/}).first()
    ).toBeVisible({timeout: 20_000});
}

/** The "Choose a predefined message…" template chooser of a legacy window. */
function templateChooser(scope) {
    return scope.locator('select[name="template"]');
}

/** The "Do not send email to Reviewer." box of a legacy window. */
function skipEmailBox(scope) {
    return scope.locator('input[name="skipEmail"]');
}

/**
 * A later-round entry's "Reassign" button (Rule 8). Its accessible name is
 * "Reassign {full name}" (the visible "Reassign" text is aria-hidden).
 */
function reassignButton(entry) {
    return entry.getByRole('button', {name: /^Reassign /});
}

/**
 * Press the row's "Thank Reviewer" button and return the window, settled on
 * its prefilled message (TinyMCE `message`).
 */
async function openThankReviewer(page, row) {
    await pastWindowCloseSlot(page);
    await row.getByRole('button', {name: 'Thank Reviewer'}).click();
    const thankModal = topModal(page);
    await expect(
        thankModal.getByRole('button', {name: 'Thank Reviewer', exact: true})
    ).toBeVisible({timeout: 20_000});
    await awaitTinyMce(page, 'message');
    return thankModal;
}

/**
 * "OK" on an open Edit window (form#editReviewForm); resolves once the
 * window has closed. `[data-cy="active-modal"]` marks the top window only,
 * so the close is read as the "Review Type" group leaving the top window.
 * The window refuses silently (stays open, `update-review` 200) when the
 * review due date is earlier than the response due date (screen notes pA).
 */
async function saveEditReview(editModal) {
    // A ticked or unticked file box slides the "No Files Selected" warning.
    await waitForLegacyFormSettled(editModal.page(), editModal);
    await editModal.getByRole('button', {name: 'OK', exact: true}).click();
    await expect(editModal.getByText('Review Type')).toBeHidden({timeout: 20_000});
}

/**
 * Move one due date of the row's assignment through its Edit window, by a
 * calendar pick (a typed date is discarded, screen notes pD1): `fieldName`
 * is `responseDueDate` or `reviewDueDate`. The screens' only route to an
 * overdue assignment (U28 footnote s): a past date is accepted, and the
 * reviewer receives "Your review assignment has been changed".
 */
async function moveDueDate(page, row, fieldName, date) {
    const editModal = await openEditReview(page, row);
    await pickDate(page, editModal, fieldName, date);
    await saveEditReview(editModal);
}

/**
 * Change the row's review type through its Edit window: tick the "Review
 * Type" radio `label` ("Open", "Anonymous Reviewer/Anonymous Author", …)
 * and save. The screens' only route to a second review type on one
 * submission, the review method being no seed key (U28 footnote s, S9).
 */
async function setReviewType(page, row, label) {
    const editModal = await openEditReview(page, row);
    await reviewTypeRadio(editModal, label).check();
    await expect(reviewTypeRadio(editModal, label)).toBeChecked();
    await saveEditReview(editModal);
}

/**
 * Press the overdue row's "Send Reminder" (a row control, not a menu
 * entry) and send the "Review Reminder" window as it comes (template
 * preset, message loaded into TinyMCE `message`). Resolves once the window
 * has closed; the reminder email carries its own one-click link when the
 * setting is on (U28 Rule 16).
 */
async function sendReminder(page, row) {
    await row.getByRole('button', {name: 'Send Reminder', exact: true}).click();
    const reminderModal = topModal(page);
    await expect(reminderModal.getByText('Review Schedule')).toBeVisible({timeout: 20_000});
    await awaitTinyMce(page, 'message');
    await reminderModal.getByRole('button', {name: 'Send Reminder', exact: true}).click();
    await expect(reminderModal.getByText('Review Schedule')).toBeHidden({timeout: 20_000});
}

/**
 * "Resend Review Request" from a declined row's More Actions (U27 Rule
 * 13): the window is sent as it comes (fresh due dates preset, message in
 * TinyMCE `personalMessage`). Resolves once the row reads "Request Resent";
 * the reviewer's list then shows the request as unanswered again.
 */
async function resendReviewRequest(page, row) {
    const menu = await openRowMenu(page, row);
    await menuEntry(menu, 'Resend Review Request').click();
    const resendModal = topModal(page);
    await awaitTinyMce(page, 'personalMessage');
    await resendModal.getByRole('button', {name: 'Resend Review Request', exact: true}).click();
    await expect(row).toContainText('Request Resent', {timeout: 20_000});
}

/**
 * Wait out the modal store's close slot (patterns.md pitfall 4f): for 450
 * ms after a window closes the page still counts it as open, and an opener
 * pressed again in that time opens nothing. A page timer longer than the
 * app's, before the next opener.
 */
async function pastWindowCloseSlot(page) {
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 500)));
}

/**
 * Press a legacy window's top "Close" (its header button) and answer any
 * browser question the press raises: `answer` 'accept' is the question's
 * "OK", 'dismiss' its "Cancel". A changed form asks "The data on this form
 * has changed. Do you wish to continue without saving?" through the
 * browser's confirm() inside the click (FormHandler.containerCloseHandler,
 * screen notes ccI29), so the handler is on before the press and the
 * question is in the returned list once the click resolves. An empty list
 * with the window gone is "closes at once, nothing asks"; the caller reads
 * the window's state.
 *
 * @returns {Promise<string[]>} the questions asked, in order
 */
async function pressTopClose(page, window, answer = 'dismiss') {
    return answering(page, answer, () =>
        window.getByRole('button', {name: 'Close', exact: true}).first().click()
    );
}

/**
 * The page notices in the app's toast stack (`.app__notifications`), the
 * visible ones only (an expired notice lingers hidden). Never a window's own
 * notice-styled warning ("No Files Selected", "No Files Uploaded"), which
 * carries the same class.
 */
function pageNotices(page) {
    return page.locator('.app__notifications .pkpNotification:visible');
}

/**
 * The text of a downloaded PDF, read with the app's own pdf.js (the
 * "PDF.js PDF Viewer" plugin's build, a static file on the worker's
 * server) in a tab of the caller's context opened for the read and
 * closed after it. Pages are joined by a newline, a page's text items by
 * a space; a caller compares with whitespace removed, since pdf.js may
 * split a line into several items.
 */
async function pdfText(page, filePath) {
    const reader = await page.context().newPage();
    try {
        await reader.goto('/plugins/generic/pdfJsViewer/pdf.js/LICENSE');
        const data = fs.readFileSync(filePath).toString('base64');
        return await reader.evaluate(async (b64) => {
            const lib = await import('/plugins/generic/pdfJsViewer/pdf.js/build/pdf.mjs');
            lib.GlobalWorkerOptions.workerSrc = '/plugins/generic/pdfJsViewer/pdf.js/build/pdf.worker.mjs';
            const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
            const doc = await lib.getDocument({data: bytes}).promise;
            const pages = [];
            for (let i = 1; i <= doc.numPages; i++) {
                const content = await (await doc.getPage(i)).getTextContent();
                pages.push(content.items.map((x) => x.str).join(' '));
            }
            return pages.join('\n');
        }, data);
    } finally {
        await reader.close();
    }
}

/**
 * Type each answer into its single-word text box on the reviewer's step 3
 * (`{question: answer}`): the box is the `.section` filtered by the
 * question (its `<label>`), the input carrying no accessible name.
 */
async function fillReviewFormAnswers(wizard, answers) {
    for (const [question, answer] of Object.entries(answers)) {
        const box = wizard.step3Form
            .locator('.section')
            .filter({hasText: question})
            .last()
            .locator('input[type="text"][name^="reviewFormResponses"]');
        await box.fill(answer);
        await expect(box).toHaveValue(answer);
    }
}

/**
 * Submit a review on a review form through the reviewer's own wizard: a
 * seeded `accepted` request opens on step 1 with "Save and continue"
 * (screen notes ccI27), step 2's "Continue to Step #3", then each text
 * question of `answers` ({question: answer}) is filled in its own section
 * of step 3's form, each radio option of `options` picked, and "Submit
 * Review" is confirmed.
 */
async function submitFormReview(page, contextPath, submissionId, answers, options = []) {
    const wizard = new ReviewWizardPage(page, contextPath, {privateBoxLabel: 'For editor only'});
    await wizard.goto(submissionId);
    await wizard.expectStep(1);
    await wizard.saveAndContinueButton.click();
    await wizard.expectStep(2);
    await wizard.continueToStep3();
    await fillReviewFormAnswers(wizard, answers);
    for (const option of options) {
        await wizard.formRadio(option).check();
        await expect(wizard.formRadio(option)).toBeChecked();
    }
    await wizard.submitReview();
    await wizard.expectCompleted();
}

/** The row's "Competing Interests" badge (status cell, Rule 2). */
function competingInterestsBadge(row) {
    return row.getByText('Competing Interests', {exact: true});
}

/** A date and time as the review windows print it ("2026-11-12 04:27 AM"). */
const DATE_TIME = '\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2} [AP]M';

/**
 * Type `text` at the end of a legacy window's TinyMCE message (the
 * `message` editor of "Thank Reviewer"), once the editor is initialized.
 */
async function appendToMessage(page, idPrefix, text) {
    const frame = page.locator(`iframe[id^="${idPrefix}"]`).last();
    await waitForEditorReady(page, await editorIdOf(frame));
    const body = frame.contentFrame().locator('body');
    await body.click();
    await page.keyboard.press('ControlOrMeta+End');
    await page.keyboard.type(` ${text}`);
    await expect(body).toContainText(text);
}

/**
 * Empty the press's "Competing Interests" policy on Settings › Workflow ›
 * Review › "Reviewer Guidance" and save it (U27 scenario 21 drives this
 * step on screen; the policy itself is seeded through the context's
 * `review` passthrough). Resolves on the form's "Saved".
 */
async function clearCompetingInterestsPolicy(page, contextPath) {
    const {PressReviewSettingsPage} = require('./ReviewSettingsPages.js');
    const settings = new PressReviewSettingsPage(page, contextPath);
    await settings.goto('Reviewer Guidance');
    const frame = page.locator('iframe[id^="reviewerGuidance-competingInterests-control"]').first();
    await expect(frame).toBeVisible({timeout: 30_000});
    await waitForEditorReady(page, await editorIdOf(frame));
    const body = frame.contentFrame().locator('body');
    await expect(body).toContainText(/\w/);
    await body.click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    await expect(body).toHaveText('');
    await settings.guidance.save();
}

/**
 * The rows of the reviewer wizard's step-3 "Reviewer Files" grid, in
 * screen order (newest first); read through a locator assertion.
 */
function reviewerStepFileRows(wizard) {
    return wizard.reviewerFilesGrid.locator('tbody tr.gridRow');
}

/**
 * Delete a file the reviewer uploaded on step 3: the row's "Delete",
 * confirmed in "Are you sure you wish to delete this item? …" by "OK";
 * resolves once the row is gone from the grid.
 */
async function deleteReviewerStepFile(page, wizard, fileName) {
    const controls = await wizard.reviewerFileActions(wizard.reviewerFileRow(fileName).first());
    await controls.getByRole('link', {name: 'Delete', exact: true}).click();
    const dialog = page
        .getByRole('dialog')
        .filter({hasText: 'Are you sure you wish to delete this item? This action cannot be undone.'});
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    await expect(dialog).toHaveCount(0, {timeout: 20_000});
    await expect(wizard.reviewerFileRow(fileName)).toHaveCount(0, {timeout: 20_000});
}

/**
 * Run `act` with the browser's questions answered: 'accept' is "OK",
 * 'dismiss' "Cancel". Resolves with the questions asked, in order.
 *
 * @returns {Promise<string[]>}
 */
async function answering(page, answer, act) {
    const asked = [];
    const onDialog = (dialog) => {
        asked.push(dialog.message());
        (answer === 'accept' ? dialog.accept() : dialog.dismiss()).catch(() => {});
    };
    page.on('dialog', onDialog);
    try {
        await act();
        await waitForJQueryIdle(page);
    } finally {
        page.off('dialog', onDialog);
    }
    return asked;
}

// ---------------------------------------------------------------------
// "History"
// ---------------------------------------------------------------------

/** Open the row's "History" window and return it, its milestones shown. */
async function openHistory(page, row) {
    const menu = await openRowMenu(page, row);
    await menuEntry(menu, 'History').click();
    const historyModal = topModal(page);
    await expect(historyLines(historyModal).first()).toBeVisible({timeout: 20_000});
    return historyModal;
}

/** The lines of an open "History" window ("2026-12-29 03:56 AM Notified"). */
function historyLines(historyModal) {
    return historyModal.locator('.pkp_review_history > div');
}

// ---------------------------------------------------------------------
// "Unassign Reviewer" and "Cancel Reviewer": one form, two titles
// ---------------------------------------------------------------------

/**
 * Open the row's "Unassign Reviewer" or "Cancel Reviewer" (`entry`) and
 * return the window's form, settled on its loaded message.
 */
async function openRemoveReviewer(page, row, entry) {
    const menu = await openRowMenu(page, row);
    await menuEntry(menu, entry).click();
    const form = page.locator('form#unassignReviewerForm').last();
    await expect(form.getByRole('button', {name: entry, exact: true})).toBeVisible({timeout: 30_000});
    await awaitTinyMce(page, 'personalMessage');
    await waitForLegacyFormSettled(page, form);
    return form;
}

/** Send an open "Unassign Reviewer" or "Cancel Reviewer" window as it stands. */
async function sendRemoveReviewer(page, form, entry) {
    await form.getByRole('button', {name: entry, exact: true}).click();
    await expect(form).toBeHidden({timeout: 30_000});
    await pastWindowCloseSlot(page);
}

/**
 * "Cancel Reviewer" from an answered row's More Actions (Rule 17), sent as
 * it comes. Resolves once the row reads "Request Cancelled".
 */
async function cancelReviewer(page, row) {
    const form = await openRemoveReviewer(page, row, 'Cancel Reviewer');
    await sendRemoveReviewer(page, form, 'Cancel Reviewer');
    await expect(row).toContainText('Request Cancelled', {timeout: 20_000});
}

/**
 * "Unassign Reviewer" from an unanswered row's More Actions (Rule 17), sent
 * as it comes. Resolves once the row is gone from the Reviewers panel.
 */
async function unassignReviewer(page, row) {
    const form = await openRemoveReviewer(page, row, 'Unassign Reviewer');
    await sendRemoveReviewer(page, form, 'Unassign Reviewer');
    await expect(row).toHaveCount(0, {timeout: 30_000});
}

module.exports = {
    openHistory,
    historyLines,
    openRemoveReviewer,
    sendRemoveReviewer,
    cancelReviewer,
    unassignReviewer,
    reviewerStepFileRows,
    deleteReviewerStepFile,
    reviewerPanel,
    pastWindowCloseSlot,
    pressTopClose,
    pageNotices,
    pdfText,
    submitFormReview,
    fillReviewFormAnswers,
    competingInterestsBadge,
    DATE_TIME,
    appendToMessage,
    clearCompetingInterestsPolicy,
    saveEditReview,
    moveDueDate,
    setReviewType,
    sendReminder,
    resendReviewRequest,
    reviewerRow,
    openRowMenu,
    menuEntry,
    menuEntries,
    authorList,
    authorName,
    openFiltersSidebar,
    filterSlider,
    filterSliderInput,
    filterEnableButton,
    filterClearButton,
    listEntries,
    paginationBar,
    noFilesWarning,
    filesToBeReviewedGrid,
    openFilesToBeReviewed,
    cancelAddReviewer,
    reviewTypeRadio,
    openReminder,
    revertDecision,
    closeRowMenu,
    columnHeader,
    statusTitle,
    toasts,
    openEditorialNotes,
    closeLegacyWindow,
    openActivityLog,
    activityLogRow,
    enrollSearchBox,
    enrollAutocomplete,
    reviewFormSelect,
    reviewFormSelected,
    cancelEditReview,
    templateChooser,
    skipEmailBox,
    reassignButton,
    openThankReviewer,
    openAddReviewer,
    searchReviewerList,
    reviewerListEntry,
    selectButton,
    selectReviewerAndAwaitForm,
    awaitLetterEditorReady,
    awaitRequestFormReady,
    addReviewerFromList,
    openEditReview,
    grantFileToReviewer,
    editReviewFileBox,
    setEditReviewFile,
    isoDate,
    daysFromNow,
    pickDate,
    typeDate,
    dateAltField,
    completeReview,
    awaitTinyMce,
};
