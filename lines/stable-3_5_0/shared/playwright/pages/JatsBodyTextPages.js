// @ts-check
/**
 * @file lines/stable-3_5_0/shared/playwright/pages/JatsBodyTextPages.js
 *
 * Page object for the JATS & Body Text feature (spec:
 * lines/stable-3_5_0/docs/specs/U48-jats-and-body-text.md). The feature is a
 * journal's only ({OJS}); the OMP and OPS suites read its absence through the
 * shared `WorkflowPage` and never import this file. This version has the
 * "JATS XML" page alone: no "Body Text" page, no "Export", no box that makes
 * the XML public.
 *
 * Surfaces:
 * - JatsPage — the workflow's Publication › "JATS XML" page
 *   (`WorkflowPublicationJats.vue`): the box headed "JATS XML" with
 *   "Upload" or "Delete", and "Download", on the heading's right, the XML
 *   below and the line under it; the "Confirm deleting JATS XML" window;
 *   the drop area a file dragged from the computer brings up
 *   (`FileUploader.vue`).
 * - bodyPart — the text of the XML's `<body>`.
 * - The reader side: the article page's galley links (`a.obj_galley_link`),
 *   a typed address that downloads, a typed address that shows a page.
 *
 * DOM facts (U48 claim check, ccK1 and ccK2, 2026-12-31;
 * `.reports/U48-stable-3_5_0/screen-notes.md`):
 * - the page is reached from the side menu only, always on the version
 *   chosen in "All Versions" (`WorkflowPage.chooseVersion()`);
 * - the box is `.filePanel__ready` once its XML has arrived and
 *   `.filePanel__loading` (the loading sign) until then. A refused upload
 *   leaves the sign up for good, so a refusal is bounded by the upload's
 *   answer, never by the sign going;
 * - "Delete" is sent as a DELETE with an override header beside it;
 * - the drop area is `.fileUploader`, always in the page, transparent until
 *   a drag brings `-isDragging`; it stands over the workflow below its
 *   header, but does not follow the page when that is scrolled (Rule 3a, A33),
 *   so a drag here starts from the page's top. A drag is the browser's own (CDP `Input.dispatchDragEvent` with
 *   files from the disk). A drag taken away again sends the page no
 *   `dragleave` that way, so "the area goes when the drag leaves" cannot be
 *   read; a drop anywhere, the header included, takes it away.
 */
const fs = require('fs');
const path = require('path');
const {expect} = require('@playwright/test');
const {BasePage} = require('./BasePage.js');
const {captureDownload} = require('./SubmissionFilesPages.js');
const {pastCloseWindow} = require('./IdentifiersPages.js');

const T = 30_000;

/** The page's strings, verbatim. */
const TEXT = {
    jatsPage: 'JATS XML',
    boxHeading: 'JATS XML',
    generatedLine: 'This JATS file is generated automatically by the submission metadata',
    deleteTitle: 'Confirm deleting JATS XML',
    deleteMessage: 'You are about to remove the existing JATS XML File from this publication. Are you sure?',
    deleteButton: 'Delete JATS File',
    dropArea: 'Drop files here to upload',
    notFound: '404 Not Found',
};
exports.JATS_TEXT = TEXT;

/** Whitespace folded, ends trimmed. */
function flat(text) {
    return (text || '').replace(/\s+/g, ' ').trim();
}

/**
 * A moment as the JATS page's line prints it (`YYYY-MM-DD HH:MM:SS`, the
 * server's clock; the fleet and the runner both run on UTC).
 *
 * @param {Date} date
 */
function serverStamp(date) {
    return date.toISOString().slice(0, 19).replace('T', ' ');
}
exports.serverStamp = serverStamp;

/**
 * The browser's local clock as the generated XML's download name prints
 * it (`YYYYMMDD-HHMMSS`), read in the page.
 *
 * @param {import('@playwright/test').Page} page
 */
async function browserStamp(page) {
    return page.evaluate(() => {
        const now = new Date();
        const two = (/** @type {number} */ n) => String(n).padStart(2, '0');
        return `${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}`;
    });
}
exports.browserStamp = browserStamp;

/**
 * A download's name and its content as text.
 *
 * @param {import('@playwright/test').Download} download
 */
async function readDownload(download) {
    const file = await download.path();
    return {name: download.suggestedFilename(), text: file ? fs.readFileSync(file, 'utf8') : ''};
}

/**
 * The XML's body part: its text, '' for one that is there and empty
 * (`<body/>`), null when the XML has none.
 *
 * @param {string} xml
 */
function bodyPart(xml) {
    if (/<body\s*\/>/.test(xml)) return '';
    const match = xml.match(/<body(?:\s[^>]*)?>([\s\S]*)<\/body>/);
    return match ? flat(match[1]) : null;
}
exports.bodyPart = bodyPart;

/** A request to the page's own address, whatever its method. */
const isJatsCall = (/** @type {string} */ url) => /\/publications\/\d+\/jats$/.test(new URL(url).pathname);

// -------------------------------------------------------------------------
// The "JATS XML" page
// -------------------------------------------------------------------------

exports.JatsPage = class JatsPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('./WorkflowPage.js').WorkflowPage} frame the workflow panel
     */
    constructor(page, frame) {
        super(page);
        this.frame = frame;
    }

    /** Open a submission's workflow (editorial view), then side menu › "JATS XML". */
    async open(submissionId) {
        await this.frame.gotoEditorial(submissionId);
        await this.openFromMenu();
    }

    /** Side menu › "JATS XML" (the panel already open). */
    async openFromMenu() {
        await this.frame.selectPage(TEXT.jatsPage);
        await this.expectLoaded();
    }

    /** Choose "Title & Abstract" in the side menu, then "JATS XML" again: the page is read anew. */
    async leaveAndReopen() {
        await this.frame.selectPage('Title & Abstract');
        await this.openFromMenu();
    }

    /** The heading and the box have arrived, the XML fetched. */
    async expectLoaded() {
        await this.frame.expectPageHeading(TEXT.jatsPage);
        await expect(this.ready()).toBeVisible({timeout: T});
        await expect(this.xml()).not.toHaveText('', {timeout: T});
    }

    /** The page's panel. */
    panel() {
        return this.page.locator('.jatsPanel').first();
    }

    /** The loaded box (absent while the XML is fetched). */
    ready() {
        return this.panel().locator('.filePanel__ready');
    }

    /** The loading sign in the box's place. */
    loadingSign() {
        return this.panel().locator('.filePanel__loading .pkpSpinner');
    }

    /** The box's heading ("JATS XML"), one level under the page's. */
    boxHeading() {
        return this.panel().locator('.filePanel__header').getByRole('heading', {level: 3});
    }

    /** The visible buttons' labels, left to right. */
    async buttonLabels() {
        const labels = await this.panel()
            .locator('.filePanel__header button')
            .evaluateAll((buttons) =>
                buttons
                    .filter((b) => b.getClientRects().length > 0)
                    .map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim())
            );
        return labels.filter(Boolean);
    }

    /** The page offers exactly these buttons, left to right (an auto-waited read). */
    async expectButtons(labels) {
        await expect.poll(() => this.buttonLabels(), {timeout: T}).toEqual(labels);
    }

    /** The loaded page holds no box to tick, no list to choose from and no field: nothing but its buttons. */
    async expectNoChoice() {
        await expect(this.ready()).toBeVisible({timeout: T});
        await expect(this.ready().locator('input, select, textarea, [role="checkbox"], [role="radio"], [role="combobox"]')).toHaveCount(0);
    }

    /** A button by its exact label. */
    button(label) {
        return this.panel().locator('.filePanel__header').getByRole('button', {name: label, exact: true});
    }

    /** The XML as shown (coloured markup, read as text). */
    xml() {
        return this.panel().locator('.filePanel__fileContent');
    }

    /** The XML's text. */
    async xmlText() {
        return (await this.xml().innerText()).trim();
    }

    /** The line under the XML. */
    line() {
        return this.panel().locator('.filePanel__defaultContentFooter, .filePanel__fileContentFooter');
    }

    // --- "Upload" ---------------------------------------------------------

    /** The answer to the upload an action sends (armed before it). */
    async uploadDuring(action) {
        const answered = this.page.waitForResponse((r) => isJatsCall(r.url()) && r.request().method() === 'POST', {timeout: T});
        answered.catch(() => {}); // awaited below; an action that fails says why first
        await action();
        return answered;
    }

    /**
     * Press "Upload" and choose `file`: the upload's answer, whatever it is
     * (the page is not waited for).
     *
     * @param {string} file an absolute path
     */
    async chooseFile(file) {
        const chooser = this.page.waitForEvent('filechooser', {timeout: T});
        await this.button('Upload').click();
        const opened = await chooser;
        return this.uploadDuring(() => opened.setFiles(file));
    }

    /**
     * Press "Upload" and choose `file`: taken, and the page showing an
     * uploaded file.
     *
     * @param {string} file an absolute path
     */
    async upload(file) {
        const response = await this.chooseFile(file);
        expect(response.ok(), 'the upload is taken').toBe(true);
        await expect(this.panel().locator('.filePanel__fileContentFooter')).toBeVisible({timeout: T});
        return response;
    }

    // --- a file dragged from the computer ---------------------------------

    /** The drop area. */
    dropArea() {
        return this.panel().locator('.fileUploader');
    }

    /** The part of the workflow below its header, which scrolls. */
    scrolledPart() {
        return this.frame.dialog().locator('.pkp-modal-scroll-container').first();
    }

    /** The middle of an element on screen. */
    async middleOf(locator) {
        const box = await locator.boundingBox();
        if (!box) {
            throw new Error('the workflow is not on screen');
        }
        return {x: box.x + box.width / 2, y: box.y + box.height / 2};
    }

    /** The middle of the workflow below its header, where a drop is the page's. */
    async pagePoint() {
        return this.middleOf(this.scrolledPart());
    }

    /** The middle of the workflow's header, the strip with the article's title. */
    async headerPoint() {
        return this.middleOf(this.frame.header());
    }

    /**
     * Drag files from the computer over the page, scrolled to its top: the
     * drop area shows. Returns `drop(point)`, which lets go there.
     *
     * @param {string|string[]} files absolute paths; the browser hands them over in this order
     */
    async dragOver(files) {
        const session = await this.page.context().newCDPSession(this.page);
        const data = {items: [], files: [].concat(/** @type {any} */ (files)), dragOperationsMask: 1};
        const send = (/** @type {'dragEnter'|'dragOver'|'drop'} */ type, /** @type {{x: number, y: number}} */ at) =>
            session.send('Input.dispatchDragEvent', {type, ...at, data});
        await this.scrolledPart().evaluate((el) => el.scrollTo(0, 0));
        const start = await this.pagePoint();
        await send('dragEnter', start);
        await send('dragOver', start);
        await expect(this.dropArea()).toHaveClass(/-isDragging/, {timeout: T});
        return {
            drop: async (/** @type {{x: number, y: number}} */ at) => {
                await send('dragOver', at);
                await send('drop', at);
                await session.detach();
            },
        };
    }

    /** The drop area shows its words and covers the whole workflow below its header. */
    async expectDropAreaBelowHeader() {
        await expect(this.dropArea()).toHaveCSS('opacity', '1', {timeout: T});
        await expect(this.dropArea()).toContainText(TEXT.dropArea);
        await expect
            .poll(
                async () => {
                    const area = await this.dropArea().boundingBox();
                    const part = await this.scrolledPart().boundingBox();
                    const header = await this.frame.header().boundingBox();
                    const window = this.page.viewportSize();
                    if (!area || !part || !header || !window) return 'not on screen';
                    const off = Math.max(
                        Math.abs(area.x - part.x),
                        Math.abs(area.y - part.y),
                        Math.abs(area.x + area.width - (part.x + part.width)),
                        Math.abs(area.y + area.height - window.height)
                    );
                    return [off <= 1, area.y >= header.y + header.height];
                },
                {message: 'the drop area covers the part below the header, to the bottom of the window, and not the header', timeout: T}
            )
            .toEqual([true, true]);
    }

    /** Drop a file on the page: the upload's answer (the page is not waited for). Two files: `dropTogether()`. */
    async dropOnPage(/** @type {string} */ file) {
        const drag = await this.dragOver(file);
        const at = await this.pagePoint();
        return this.uploadDuring(() => drag.drop(at));
    }

    /**
     * Drop two files on the page together and have the server take `taken`
     * before the other: the two answers, `taken`'s first. The page sends both
     * at once on two connections, so left alone the server takes either
     * first, and the page shows the stored file only when that one was first
     * in the drop (Rule 4b; flake diagnosis 2027-01-01, u48s13). The other
     * request waits for `taken`'s answer and goes out unchanged.
     *
     * @param {[string, string]} files absolute paths; the browser hands them over in this order
     * @param {string} taken the one of them the server takes first
     */
    async dropTogether(files, taken) {
        const other = files.find((f) => f !== taken);
        /** Each upload's file, read where its body can be: at the route. @type {Map<import('@playwright/test').Request, string | undefined>} */
        const fileOf = new Map();
        /** @type {() => void} */
        let letGo = () => {};
        const answered = new Promise((resolve) => {
            letGo = () => resolve(undefined);
        });
        const hold = async (/** @type {import('@playwright/test').Route} */ route) => {
            const request = route.request();
            if (request.method() === 'POST') {
                const body = request.postDataBuffer()?.toString('latin1') ?? '';
                const file = files.find((f) => body.includes(path.basename(f)));
                fileOf.set(request, file);
                if (file !== taken) await answered;
            }
            // fallback(), not continue(): the harness's own levers hold requests too.
            await route.fallback().catch(() => {});
        };
        const answerTo = (/** @type {string | undefined} */ file) => {
            const response = this.page.waitForResponse((r) => fileOf.has(r.request()) && fileOf.get(r.request()) === file, {timeout: T});
            response.catch(() => {}); // awaited below; a drop that fails says why first
            return response;
        };
        const jatsUrl = (/** @type {URL} */ url) => isJatsCall(url.href);
        await this.page.route(jatsUrl, hold);
        try {
            const first = answerTo(taken);
            const second = answerTo(other);
            const drag = await this.dragOver(files);
            await drag.drop(await this.pagePoint());
            const taking = await first;
            letGo();
            return [taking, await second];
        } finally {
            letGo();
            await this.page.unroute(jatsUrl, hold);
        }
    }

    /**
     * After a refused upload's answer: the page keeps its loading sign, and
     * no window has come. Give the page the time its own handling takes (it
     * redraws within a few frames of the answer) before the read.
     */
    async expectStillLoading() {
        await pastCloseWindow(this.page);
        await expect(this.loadingSign()).toBeVisible({timeout: T});
        await expect(this.ready()).toHaveCount(0);
        await expect(this.frame.errorDialog()).toHaveCount(0);
    }

    // --- "Download" -------------------------------------------------------

    /** Press "Download": the file the browser saves, `{name, text}`. */
    async download() {
        const {download} = await captureDownload(this.page, () => this.button('Download').click());
        return readDownload(download);
    }

    // --- "Delete" ---------------------------------------------------------

    /** The "Confirm deleting JATS XML" window. */
    deleteDialog() {
        return this.page.getByRole('dialog', {name: TEXT.deleteTitle, exact: true});
    }

    /** Press "Delete": the window, open. */
    async openDelete() {
        await this.button('Delete').click();
        await expect(this.deleteDialog()).toBeVisible({timeout: T});
        return this.deleteDialog();
    }

    /** The window's "Cancel": it closes. */
    async cancelDelete() {
        await this.deleteDialog().getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(this.deleteDialog()).toHaveCount(0, {timeout: T});
        await pastCloseWindow(this.page);
    }

    /** The window's "Delete JATS File": taken, and the page showing the generated XML. */
    async confirmDelete() {
        const deleted = this.page.waitForResponse((r) => isJatsCall(r.url()) && r.request().method() === 'DELETE', {timeout: T});
        await this.deleteDialog().getByRole('button', {name: TEXT.deleteButton, exact: true}).click();
        expect((await deleted).ok(), 'the delete is taken').toBe(true);
        await expect(this.deleteDialog()).toHaveCount(0, {timeout: T});
        await expect(this.panel().locator('.filePanel__defaultContentFooter')).toBeVisible({timeout: T});
        await pastCloseWindow(this.page);
    }
};

// -------------------------------------------------------------------------
// The reader side
// -------------------------------------------------------------------------

/** Every galley link on the article page. */
function articleLinks(page) {
    return page.locator('a.obj_galley_link');
}
exports.articleLinks = articleLinks;

/** Any link on the page that reads "JATS XML". */
function jatsLink(page) {
    return page.getByRole('link', {name: /JATS/i});
}
exports.jatsLink = jatsLink;

/**
 * Open the article's page (`/article/view/{id}`) and wait for its title.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} contextPath
 * @param {number} submissionId
 */
async function openArticle(page, contextPath, submissionId) {
    await page.goto(`/index.php/${contextPath}/article/view/${submissionId}`);
    await expect(page.locator('h1.page_title')).toBeVisible({timeout: T});
}
exports.openArticle = openArticle;

/**
 * Type an address that downloads: `page.goto()` throws "Download is
 * starting" (ccK2), so the download event is what answers. Returns the
 * file the browser saves.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} url
 */
async function gotoDownload(page, url) {
    const {download} = await captureDownload(page, () =>
        page.goto(url).then(
            () => null,
            (error) => {
                if (!/Download is starting/.test(String(error.message))) {
                    throw error;
                }
            }
        )
    );
    return readDownload(download);
}
exports.gotoDownload = gotoDownload;

/**
 * Type an address and return the page's whole text once it has loaded.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} url
 */
async function gotoText(page, url) {
    const response = await page.goto(url);
    await expect(page.locator('body')).not.toHaveText('', {timeout: T});
    return {status: response ? response.status() : null, text: flat(await page.locator('body').innerText())};
}
exports.gotoText = gotoText;
