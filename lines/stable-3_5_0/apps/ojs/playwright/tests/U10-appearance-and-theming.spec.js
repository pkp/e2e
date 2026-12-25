// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U10-appearance-and-theming.spec.js
 *
 * Appearance & theming — the OJS suite of stable-3_5_0, one test per
 * canonical scenario the spec runs on a journal: scenarios 1–8 and 11
 * (common) and 9 and 10 ({OJS}).
 * Spec: lines/stable-3_5_0/docs/specs/U10-appearance-and-theming.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out):
 * - 🐞 A3, A4, A5, A7, A8, A9, A11, A12, A15, A16, A17, A18, A20, A22, A23,
 *   A24, A26, A27, A28, A29, A30 and ❓ A2, A10, A13, A14, A19, OJS7; A1 is
 *   a press's and a preprint server's. Where a scenario meets one, the test
 *   goes round it: S4 and S5 find the ordering arrows by their class and
 *   text, never by the name a screen reader hears (A3); S4 leaves "Setup"
 *   unsaved while the placed block's plugin is off (A4); S1 and S3 never
 *   open the address of the removed style sheet or thumbnail (A5, A20);
 *   every file a box refuses is dropped on it, and neither its "Upload File"
 *   nor the tab's "Save" is pressed before a reload (A7); S3's BMP "Logo"
 *   reads the notice and the form's foot, never what the box shows (A16);
 *   S5 compares the masthead's headings with the list's order as read,
 *   never a fixed order between roles of one level (A14).
 *
 * Seeding: scenario endpoints only. Every scenario runs on its own scratch
 * journal with a throwaway Journal Manager (footnote sc): S1 seeds the
 * "Journal Summary" (`context.description`); S5 current and former members of
 * three roles (`users[]`, `pastRoles[]`); S6 three published articles in the
 * category "Arts", their publication dates on three days; S7 and S8
 * announcements with one on the home page (`enableAnnouncements`,
 * `numAnnouncementsHomepage`, `announcements[]`), S7 French under "UI" alone
 * (`context.supportedLocales`), S8 English and French under "UI" and "Forms"
 * (`context.supportedLocales`, `supportedFormLocales`); S7 two submissions in
 * review, the first with a completed review; S9 an unpublished issue, two
 * articles in it and two categories; S10 and S11 a published issue, S11 an
 * article in it, published two months ago, with last month's downloads
 * (`usage[]`). S7's decision on the second submission is recorded on screen,
 * since a seeded one puts nothing in the author's "Notifications".
 * ""Developed By" Block", "Consider role in masthead list", "Publish Issue"
 * and "Publishing Mode" are changed on screen, as the scenarios do. Pictures
 * and style sheets are made in the test and uploaded on screen. The "Date &
 * Time" labels follow the browser's clock, pinned to the spec's example (24
 * September 2026, 3:05 in the afternoon) on the page that drives the tab;
 * every other date is the server's today. Signed-out reads run in a browser
 * context with an empty storage state (patterns.md, parallel lesson 8); each
 * actor gets its own `asUser` context. Everything here runs in the parallel
 * `ojs` project.
 */
const zlib = require('zlib');
const {test: base, expect} = require('../support/fixtures.js');
const {whole} = require('../../../../shared/playwright/pages/NavigationChromePages.js');
const {PluginsTab} = require('../../../../shared/playwright/pages/CustomContentPages.js');
const {AboutPages, RolesTab} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {
    WebsiteSettings,
    SettingsWizard,
    PublicLook,
    StatisticsPage,
    EditorialLook,
    disablePlugin,
    tooBig,
} = require('../../../../shared/playwright/pages/AppearancePages.js');
const {choosePublishingMode} = require('../pages/SearchPages.js');
const {IssuesScreen} = require('../pages/PublishSchedulePages.js');
const {WorkflowPage, DecisionPage, openReadReview, openReviewHistory, historyLines, closeSideWindow} = require('../pages/ReviewStagePages.js');

const T = 30_000;

const SUMMARY = 'A journal for testing.';
const THEME_FIELDS = [
    'Theme',
    'Typography',
    'Colour',
    'Journal Summary',
    'Header Background Image',
    'Usage statistics display options',
];
const NOTO_SANS = 'Noto Sans: A digital-native font designed by Google for extensive language support.';
const LORA_OPEN_SANS = 'Lora/Open Sans: A complimentary pairing with serif headings and sans-serif body text.';
const NO_STATS = 'Do not display submission usage statistics chart for reader.';
const SUMMARY_BOX = 'Show the journal summary on the homepage.';
const HEADER_IMAGE_BOX = 'Show the homepage image as the header background.';
const BAR_CHART = 'Use bar type of the chart for usage statistics display.';
const ALT_GUIDANCE =
    'Describe this image for visitors viewing the site in a text-only browser or with assistive devices. Example: "Our editor speaking at the PKP conference."';
const WRONG_TYPE = "You can't upload files of this type.";
const MASTHEAD_BOX = 'Consider role in masthead list';
const MASTHEAD_DESCRIPTION = 'Define the order of masthead roles for public display.';
const REVIEWERS_NOTE =
    'Reviewers who completed a review in the previous calendar year will be credited in a standardized format to maintain uniformity and ensure easy discoverability in this section.';
const REQUIRED = 'This field is required.';
const AT_LEAST_ONE = 'This must be at least 1.';
const NOT_INTEGER = 'This is not a valid integer.';
const RED = 'rgb(255, 0, 0)';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** The browser clock of the "Date & Time" scenarios: the spec's example moment. */
const EXAMPLE_MOMENT = new Date('2026-09-24T15:05:00');

/** A visitor's page: a second browser context with no session at all (parallel lesson 8). */
const test = base.extend({
    visitor: async ({browser, baseURL}, use) => {
        const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'});
        const page = await context.newPage();
        await use(page);
        await context.close();
    },
});

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u10${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A scratch journal with a throwaway Journal Manager (and any further users and keys). */
async function seedJournal(ojsApi, tag, extra = {}) {
    const {users = [], ...rest} = extra;
    const answer = await ojsApi.createContext({
        tag,
        users: [{username: `${tag}mg`, givenName: 'Mona', familyName: 'Manager', email: `${tag}mg@mail.test`, roles: ['manager']}, ...users],
        ...rest,
    });
    return {manager: `${tag}mg`, name: `Scratch context ${tag}`, answer};
}

/** A page of an actor's own signed-in browser context. */
async function actorPage(asUser, username) {
    return (await asUser(username)).newPage();
}

/** The server's today (the servers run in UTC) as its parts. */
function today() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return {y: String(now.getUTCFullYear()), m: pad(now.getUTCMonth() + 1), d: pad(now.getUTCDate())};
}

/** A day so many days before the server's today, as a UTC date. */
function daysAgo(n) {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - n));
}

/** Whether a CSS colour is dark (each channel under 100). */
function isDark(colour) {
    const [r, g, b] = (colour.match(/\d+(\.\d+)?/g) || []).map(Number);
    return r < 100 && g < 100 && b < 100;
}

/** Count the upload requests a page sends from now on. */
function countUploads(page) {
    const sent = [];
    page.on('request', (r) => {
        if (/\/temporaryFiles/.test(r.url()) && r.method() === 'POST') sent.push(r.url());
    });
    return sent;
}

/** Count the settings saves a page sends from now on. */
function countSaves(page) {
    const sent = [];
    page.on('request', (r) => {
        if (/\/api\/v1\/contexts\/\d+/.test(r.url()) && r.method() === 'POST') sent.push(r.url());
    });
    return sent;
}

// ---------------------------------------------------------------------------
// Files, made in the test
// ---------------------------------------------------------------------------

function crc32(buf) {
    let table = crc32.table;
    if (!table) {
        table = crc32.table = Array.from({length: 256}, (_, n) => {
            let c = n;
            for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
            return c >>> 0;
        });
    }
    let crc = 0xffffffff;
    for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
}

/** A w×h RGB PNG, a gradient seeded by `seed`. */
function pngBuffer(w, h, seed = 0) {
    const chunk = (type, data) => {
        const len = Buffer.alloc(4);
        len.writeUInt32BE(data.length);
        const td = Buffer.concat([Buffer.from(type), data]);
        const crc = Buffer.alloc(4);
        crc.writeUInt32BE(crc32(td));
        return Buffer.concat([len, td, crc]);
    };
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(w, 0);
    ihdr.writeUInt32BE(h, 4);
    ihdr[8] = 8;
    ihdr[9] = 2;
    const raw = Buffer.alloc((w * 3 + 1) * h);
    for (let y = 0; y < h; y++) {
        const o = y * (w * 3 + 1);
        for (let x = 0; x < w * 3; x++) raw[o + 1 + x] = (x * 7 + y * 3 + seed) & 0xff;
    }
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', ihdr),
        chunk('IDAT', zlib.deflateSync(raw, {level: 9})),
        chunk('IEND', Buffer.alloc(0)),
    ]);
}

const png = (name, w, h, seed = 0) => ({name, mimeType: 'image/png', buffer: pngBuffer(w, h, seed)});
/** A PNG picture of exactly 3 MiB: a small picture with the rest of its size after its end mark. */
function bigPng(name) {
    const picture = pngBuffer(64, 64, 9);
    return {name, mimeType: 'image/png', buffer: Buffer.concat([picture, Buffer.alloc(3 * 1024 * 1024 - picture.length)])};
}
/** A style sheet that opens with a comment block and a `:root` rule, then colours every heading red (footnote sc). */
const RED_HEADINGS = {
    name: 'red-headings.css',
    mimeType: 'text/css',
    buffer: Buffer.from('/*\n * red-headings.css\n * U10 S1: a comment block first\n */\n:root {\n  --u10-accent: #ff0000;\n}\nh1, h2, h3, h4, h5, h6 { color: rgb(255, 0, 0); }\n'),
};
/** A style sheet with one rule that colours every heading red. */
const RED_RULE = {
    name: 'red-headings.css',
    mimeType: 'text/css',
    buffer: Buffer.from('h1, h2, h3, h4, h5, h6 { color: rgb(255, 0, 0); }\n'),
};
/** A w×h 24-bit BMP picture of one colour. */
function bmpBuffer(w, h, [r, g, b]) {
    const row = Math.ceil((w * 3) / 4) * 4;
    const buf = Buffer.alloc(54 + row * h);
    buf.write('BM', 0, 'ascii');
    buf.writeUInt32LE(buf.length, 2);
    buf.writeUInt32LE(54, 10);
    buf.writeUInt32LE(40, 14);
    buf.writeInt32LE(w, 18);
    buf.writeInt32LE(h, 22);
    buf.writeUInt16LE(1, 26);
    buf.writeUInt16LE(24, 28);
    buf.writeUInt32LE(row * h, 34);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) buf.set([b, g, r], 54 + y * row + x * 3);
    return buf;
}
const bmp = (name) => ({name, mimeType: 'image/bmp', buffer: bmpBuffer(120, 40, [204, 0, 0])});
/** A 1×1 JPEG picture. */
const PHOTO_JPG = {
    name: 'photo.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from(
        '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
        'base64'
    ),
};

test.describe('appearance & theming', () => {
    test("S1: a new journal's home page, its summary, its additional content and a style sheet", {tag: '@smoke'}, async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {manager} = await seedJournal(ojsApi, tag, {context: {description: SUMMARY}});
        const home = new PublicLook(visitor, tag);

        // The home page, nothing set: the header, the footer and an empty
        // page between them (Rules 11, 12); the summary nowhere (control).
        await home.goto();
        await expect(home.header).toBeVisible();
        await expect(home.footer).toBeVisible();
        expect(await home.homeParts()).toEqual([]);
        await expect(home.root).toHaveText(/^\s*$/);
        await expect(home.pageBodyText()).resolves.not.toContain(SUMMARY);
        const skipBefore = await home.skipLinkTargets();
        expect(skipBefore.length).toBeGreaterThan(0);

        // The "Theme" tab as it opens (Rules 1, 4; Fields, "Theme").
        const page = await actorPage(asUser, manager);
        const settings = new WebsiteSettings(page, tag);
        await settings.goto();
        await expect(settings.topTab('appearance')).toHaveAttribute('aria-selected', 'true');
        await expect(settings.sideTab('theme')).toHaveAttribute('aria-selected', 'true');
        const theme = settings.theme;
        await theme.ready();
        expect(await theme.themeChoices()).toEqual(['Default Theme']);
        expect(await theme.fieldLabels()).toEqual(THEME_FIELDS);
        expect(await theme.chosen('typography')).toEqual([NOTO_SANS]);
        await expect(theme.colourBox).toHaveValue('#1E6292');
        await expect(theme.box(SUMMARY_BOX)).not.toBeChecked();
        await expect(theme.box(HEADER_IMAGE_BOX)).not.toBeChecked();
        expect(await theme.chosen('displayStats')).toEqual([NO_STATS]);

        // The summary: ticked and saved, the visitor's home page gains "About
        // the Journal" with the text, and a skip link to it (Rule 7).
        await theme.box(SUMMARY_BOX).check();
        await theme.save();
        await home.reload();
        await expect(home.aboutHeading).toHaveText(whole('About the Journal'));
        await expect(home.about).toContainText(SUMMARY);
        const skipAfter = await home.skipLinkTargets();
        expect(skipAfter.length).toBe(skipBefore.length + 1);
        const added = skipAfter.filter((s) => !skipBefore.some((b) => b.href === s.href));
        expect(added).toHaveLength(1);
        expect(added[0].href).toMatch(/#homepageAbout$/);
        expect(added[0].targetInsideAbout).toBe(true);
        const themeHeadingColour = await home.colourOf(home.aboutHeading);

        // "Additional Content": at the foot of the home page, after "About the
        // Journal"; not on the "About the Journal" page (Rules 12, 19).
        const advanced = await settings.open('advanced');
        await advanced.typeAdditionalContent('Welcome text');
        await advanced.save();
        await home.reload();
        await expect(home.additionalContent).toHaveText(whole('Welcome text'));
        const parts = await home.homeParts();
        expect(parts[parts.length - 1]).toBe('additional_content');
        expect(parts.indexOf('homepage_about')).toBeGreaterThan(-1);
        expect(parts.indexOf('homepage_about')).toBeLessThan(parts.length - 1);
        await home.openFromMenu('About', 'About the Journal');
        await expect(home.heading).toHaveText(whole('About the Journal'));
        await expect(home.additionalContent).toHaveCount(0);
        await expect(home.main).not.toContainText('Welcome text');

        // The style sheet, a comment block and a `:root` rule first: the box
        // shows the file's own name and "Remove", still after "Save" (Fields,
        // the upload boxes: a ".css" file is saved whatever it holds),
        // then on the next load "styleSheet.css" as a link (Fields,
        // "Advanced"); the visitor's heading turns red, the Dashboard's
        // headings do not (Rule 26).
        const uploads = countUploads(page);
        const sheet = advanced.styleSheet;
        expect(await sheet.choose(RED_HEADINGS)).toBe(200);
        await expect(sheet.fileName).toHaveText(whole('red-headings.css'));
        await expect(sheet.removeButton).toBeVisible();
        await advanced.save();
        await expect(sheet.fileName).toHaveText(whole('red-headings.css'));
        await expect(sheet.fileLink).toHaveCount(0);
        await settings.reload();
        await settings.open('advanced');
        await expect(sheet.fileLink).toHaveText(whole('styleSheet.css'));
        await expect(sheet.fileLink).toHaveAttribute('href', /\/styleSheet\.css$/);
        await expect(sheet.removeButton).toBeVisible();
        await home.goto();
        await expect.poll(() => home.colourOf(home.aboutHeading)).toBe(RED);
        const dashboard = await (await asUser(manager)).newPage();
        await dashboard.goto(`/index.php/${tag}/dashboard/editorial`);
        await expect(dashboard.getByRole('heading').first()).toBeVisible({timeout: T});
        const dash = await new EditorialLook(dashboard).read();
        expect(dash.headingColours.length).toBeGreaterThan(0);
        expect(dash.headingColours).not.toContain(RED);
        expect(dash.styleSheets.some((href) => /styleSheet\.css/.test(href))).toBe(false);

        // Removed and saved: "About the Journal" is back in the theme's colour
        // (Rule 26).
        await sheet.removeButton.click();
        await advanced.save();
        await home.reload();
        await expect.poll(() => home.colourOf(home.aboutHeading)).toBe(themeHeadingColour);

        // A file the box does not take: dropped, refused in the box, nothing
        // sent (the style sheet's own upload above was sent: the control).
        expect(uploads).toHaveLength(1);
        await expect(sheet.uploadButton).toBeVisible();
        expect(await sheet.dropRefused(png('picture.png', 40, 40))).toBe(0);
        await expect(sheet.refusal).toHaveText(whole(WRONG_TYPE));
        expect(uploads).toHaveLength(1);
    });

    test("S2: the fonts, the header's colour and the favicon, from the journal and from the Settings Wizard", async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const {manager, name} = await seedJournal(ojsApi, tag);
        const home = new PublicLook(visitor, tag);
        const page = await actorPage(asUser, manager);
        const dashboard = await (await asUser(manager)).newPage();
        const dashboardLook = new EditorialLook(dashboard);
        const openDashboard = async () => {
            await dashboard.goto(`/index.php/${tag}/dashboard/editorial`);
            await expect(dashboard.getByRole('heading').first()).toBeVisible({timeout: T});
            return dashboardLook.read();
        };
        const dashBefore = await openDashboard();

        // Kept across side tabs, then saved: the headings in Lora, the text
        // in Open Sans (Rules 2, 5).
        const settings = new WebsiteSettings(page, tag);
        await settings.goto();
        const theme = await settings.open('theme');
        await theme.choice(LORA_OPEN_SANS).check();
        await settings.openSideTab('appearance-setup');
        await settings.openSideTab('theme');
        await expect(theme.choice(LORA_OPEN_SANS)).toBeChecked();
        await theme.save();
        // The home page of a new journal has no heading in its body: the
        // journal's name in the header is in the headings' font there; the
        // "About the Journal" page's heading is read beside it.
        await home.goto();
        let fonts = await home.fonts();
        expect(fonts.siteName).toMatch(/^"?Lora"?(,|$)/);
        expect(fonts.text).toMatch(/^"?Open Sans"?(,|$)/);
        await home.openFromMenu('About', 'About the Journal');
        await expect(home.heading).toHaveText(whole('About the Journal'));
        fonts = await home.fonts();
        expect(fonts.heading).toMatch(/^"?Lora"?(,|$)/);
        expect(fonts.text).toMatch(/^"?Open Sans"?(,|$)/);

        // "Colour", light: a yellow header with dark text, on the home page
        // and on "About the Journal" (Rule 6).
        await theme.typeColour('#FFFF00');
        await theme.save();
        for (const open of [() => home.goto(), () => home.openFromMenu('About', 'About the Journal')]) {
            await open();
            const look = await home.headerLook();
            expect(look.background).toBe('rgb(255, 255, 0)');
            expect(isDark(look.nameColour), `the name's colour ${look.nameColour} is dark`).toBe(true);
            expect(isDark(look.menuColour), `the menu's colour ${look.menuColour} is dark`).toBe(true);
        }

        // "Colour", dark: navy blue (Rule 6).
        await theme.typeColour('#000080');
        await theme.save();
        await home.goto();
        expect((await home.headerLook()).background).toBe('rgb(0, 0, 128)');

        // A three-digit code typed over "#000080": "Saved", and the header
        // stays navy blue (Rule 6); the yellow-to-navy change above is the
        // control that a save reaches the visitor's header.
        await expect(theme.colourBox).toHaveValue(/^#000080$/i);
        await theme.typeColour('#fff');
        await expect(theme.colourBox).toHaveValue('#fff');
        await theme.save();
        await home.reload();
        expect((await home.headerLook()).background).toBe('rgb(0, 0, 128)');

        // A code the box cannot read: "Saved", and the header stays navy blue
        // (Rule 6).
        await theme.typeColour('red');
        await expect(theme.colourBox).toHaveValue('red');
        await theme.save();
        await home.reload();
        expect((await home.headerLook()).background).toBe('rgb(0, 0, 128)');

        // A code without "#": the header turns red (Rule 6).
        await theme.typeColour('FF0000');
        await theme.save();
        await home.reload();
        expect((await home.headerLook()).background).toBe(RED);

        // An emptied box: "Saved" shows; reloaded, the box reads "#FF0000"
        // (Rule 6).
        await theme.typeColour('');
        await expect(theme.colourBox).toHaveValue('');
        await theme.save();
        await settings.reload();
        await settings.open('theme');
        await expect(theme.colourBox).toHaveValue('#FF0000');

        // Files the favicon box does not take, a JPEG and a BMP: refused in
        // the box, nothing sent; reloaded, "Favicon" is empty (Fields,
        // "Advanced", "A picture the server refuses"; Rule 2).
        const uploads = countUploads(page);
        let advanced = await settings.open('advanced');
        let favicon = advanced.favicon('en');
        expect(await favicon.dropRefused(PHOTO_JPG)).toBe(0);
        await expect(favicon.refusal).toHaveText(whole(WRONG_TYPE));
        expect(uploads).toHaveLength(0);
        await settings.reload();
        advanced = await settings.open('advanced');
        favicon = advanced.favicon('en');
        await expect(favicon.uploadButton).toBeVisible();
        await expect(favicon.preview).toHaveCount(0);
        await expect(favicon.refusal).toHaveCount(0);
        expect(await favicon.dropRefused(bmp('icon.bmp'))).toBe(0);
        await expect(favicon.refusal).toHaveText(whole(WRONG_TYPE));
        expect(uploads).toHaveLength(0);

        // A picture too large, 3 MiB on a server that takes 2 MiB: refused in
        // the box with both sizes, nothing sent; reloaded, "Favicon" is empty
        // (Fields, "A file refused in the box").
        await settings.reload();
        advanced = await settings.open('advanced');
        favicon = advanced.favicon('en');
        await expect(favicon.uploadButton).toBeVisible();
        const TOO_BIG = tooBig('3MiB', '2MiB');
        expect(await favicon.dropRefused(bigPng('big.png'), TOO_BIG)).toBe(0);
        await expect(favicon.refusalReading(TOO_BIG)).toBeVisible();
        expect(uploads).toHaveLength(0);
        await settings.reload();
        advanced = await settings.open('advanced');
        favicon = advanced.favicon('en');
        await expect(favicon.uploadButton).toBeVisible();
        await expect(favicon.preview).toHaveCount(0);

        // "Favicon": the browser tab's icon on the visitor's home page and on
        // the manager's Dashboard (Rule 27); the upload was sent (the control
        // of "nothing sent" above).
        const icon = png('icon.png', 32, 32, 7);
        expect(await favicon.choose(icon)).toBe(200);
        expect(uploads).toHaveLength(1);
        await advanced.save();
        await home.goto();
        const icons = await home.faviconHrefs();
        expect(icons).toHaveLength(1);
        expect(icons[0]).toMatch(/\/favicon_en\.png$/);
        const iconAnswer = await visitor.goto(icons[0]);
        expect(iconAnswer && iconAnswer.status()).toBe(200);
        expect(Buffer.compare(await iconAnswer.body(), icon.buffer), 'the icon is icon.png').toBe(0);
        expect((await openDashboard()).favicons).toEqual(icons);

        // "Favicon" replaced by another PNG in one save, on the tab loaded
        // again: the address noted before shows "icon2.png" (Side effects).
        await settings.reload();
        advanced = await settings.open('advanced');
        favicon = advanced.favicon('en');
        await favicon.removeButton.click();
        await favicon.expectUploadOffered(true);
        const icon2 = png('icon2.png', 32, 32, 90);
        expect(Buffer.compare(icon2.buffer, icon.buffer)).not.toBe(0);
        expect(await favicon.choose(icon2)).toBe(200);
        await advanced.save();
        const replaced = await visitor.goto(icons[0]);
        expect(replaced && replaced.status()).toBe(200);
        expect(Buffer.compare(await replaced.body(), icon2.buffer), 'the old address serves icon2.png').toBe(0);

        // The Site Administrator's wizard: the row's arrow, then the wizard's
        // tabs (Rule 34).
        const adminPage = await actorPage(asUser, 'admin');
        const wizard = new SettingsWizard(adminPage);
        await wizard.gotoHostedContexts();
        expect(await wizard.openRowActions(name)).toEqual(['Edit', 'Remove', 'Settings wizard']);
        await wizard.chooseWizard(name);
        expect(await wizard.topTabNames()).toEqual(['Journal Settings', 'Plugins', 'Users']);
        expect(await wizard.sideTabNames()).toEqual(['Journal', 'Appearance', 'Languages', 'Search Indexing', 'Restrict Bulk Emails']);

        // Unsaved in the wizard: kept across its side tabs, dropped without a
        // question on a reload (Rule 34).
        let appearance = await wizard.openAppearance();
        expect(await appearance.fieldLabels()).toEqual(THEME_FIELDS);
        await appearance.typeColour('#1B5E20');
        await wizard.openSideTab('Journal');
        await wizard.openSideTab('Appearance');
        await expect(appearance.colourBox).toHaveValue('#1B5E20');
        const asked = [];
        adminPage.on('dialog', (dialog) => {
            asked.push(dialog.type());
            dialog.accept().catch(() => {});
        });
        await adminPage.reload();
        await expect(adminPage.getByRole('tab').first()).toBeVisible({timeout: T});
        appearance = await wizard.openAppearance();
        await expect(appearance.colourBox).toHaveValue(/^#[0-9A-Fa-f]{6}$/);
        await expect(appearance.colourBox).not.toHaveValue('#1B5E20');
        expect(asked).toEqual([]);

        // Saved in the wizard: the visitor's header is dark green, the
        // journal's own "Theme" tab reads "#1B5E20" (Rule 34).
        await appearance.typeColour('#1B5E20');
        await appearance.save();
        await home.goto();
        expect((await home.headerLook()).background).toBe('rgb(27, 94, 32)');
        await settings.goto();
        await expect(settings.theme.colourBox).toHaveValue('#1B5E20');

        // Control: through every save the Dashboard kept its own header colour
        // and font (Rule 4).
        const dashAfter = await openDashboard();
        expect(dashAfter.headerBackground).toBe(dashBefore.headerBackground);
        expect(dashAfter.font).toBe(dashBefore.font);
    });

    test('S3: the logo, the thumbnail, the homepage image and the page footer', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {manager, name} = await seedJournal(ojsApi, tag);
        const home = new PublicLook(visitor, tag);
        const page = await actorPage(asUser, manager);
        const settings = new WebsiteSettings(page, tag);
        await settings.goto();
        let setup = await settings.open('appearance-setup');

        // "Logo" uploaded: a preview with "Remove", no "Restore Original", and
        // an empty "Alternate text" box beside it under the guidance (Fields,
        // the upload boxes).
        const logo = setup.logo('en');
        expect(await logo.choose(png('logo.png', 1600, 160, 1))).toBe(200);
        await expect(logo.thumbnail).toBeVisible();
        await expect(logo.removeButton).toBeVisible();
        await expect(logo.restoreButton).toHaveCount(0);
        await expect(logo.altText).toHaveValue('');
        await expect(logo.altTextGuidance).toHaveText(whole(ALT_GUIDANCE));
        const [thumbBox, altBox] = [await logo.thumbnail.boundingBox(), await logo.altText.boundingBox()];
        expect(altBox.x).toBeGreaterThan(thumbBox.x + thumbBox.width - 1);

        // Control: before the first "Save" the visitor's header shows the
        // journal's name, no logo (Fields, the upload boxes).
        await home.goto();
        await expect(home.textNameLink).toHaveText(whole(name));
        await expect(home.logo).toHaveCount(0);

        // "Logo" saved: in the header in place of the name, 800 × 80, "Journal
        // logo" as its description, a link to the home page; on "About the
        // Journal" too (Rule 20).
        await logo.altText.fill('Journal logo');
        await setup.save();
        await home.reload();
        const shown = await home.logoShown();
        expect({width: shown.width, height: shown.height, alt: shown.alt}).toEqual({width: 800, height: 80, alt: 'Journal logo'});
        await expect(home.textNameLink).toHaveCount(0);
        const logoSrc = shown.src;
        await home.openFromMenu('About', 'About the Journal');
        await expect(home.heading).toHaveText(whole('About the Journal'));
        expect((await home.logoShown()).src).toBe(logoSrc);
        await home.logoLink.click();
        await expect(visitor).toHaveURL(new RegExp(`/index\\.php/${tag}(/index)?/?$`));
        await expect(home.root).toBeAttached();

        // Replaced, then restored, on the tab loaded again: while the box holds
        // the picture its "Upload File" is disabled, so the new one goes in
        // after "Remove"; it arrives with an empty "Alternate text"
        // and "Restore Original"; restored, the saved logo and its text are
        // back (Fields, the upload boxes).
        await settings.reload();
        setup = await settings.open('appearance-setup');
        await expect(logo.altText).toHaveValue('Journal logo');
        await logo.expectUploadOffered(false);
        const savedPreview = await logo.thumbnail.getAttribute('src');
        expect(savedPreview).toMatch(/pageHeaderLogoImage_en\.png/);
        await logo.removeButton.click();
        await expect(logo.restoreButton).toBeVisible();
        await logo.expectUploadOffered(true);
        expect(await logo.choose(png('logo2.png', 400, 100, 2))).toBe(200);
        await expect(logo.altText).toHaveValue('');
        await expect(logo.restoreButton).toBeVisible();
        await expect(logo.thumbnail).not.toHaveAttribute('src', savedPreview);
        await logo.restoreButton.click();
        await expect(logo.thumbnail).toHaveAttribute('src', savedPreview);
        await expect(logo.altText).toHaveValue('Journal logo');

        // Replaced from the keyboard, on the tab loaded again: Tab reaches the
        // box's "Upload File", announced to a screen reader though not on
        // screen, and Enter opens the file chooser; "logo2.png" takes the
        // saved logo's place with an empty "Alternate text" and "Restore
        // Original"; restored, "logo.png" and "Journal logo" are back
        // (Fields, the upload boxes).
        await settings.reload();
        setup = await settings.open('appearance-setup');
        await expect(logo.thumbnail).toHaveAttribute('src', savedPreview);
        await expect(logo.altText).toHaveValue('Journal logo');
        await expect(logo.restoreButton).toHaveCount(0);
        await expect.poll(() => logo.uploadPresence(), {timeout: T}).toEqual({announced: true, onScreen: false});
        await expect(logo.control.getByRole('button', {name: 'Upload File', exact: true})).toHaveCount(1);
        await logo.tabToUpload();
        await expect(logo.control.getByRole('button', {name: 'Upload File', exact: true})).toBeFocused();
        expect(await logo.chooseByKeyboard(png('logo2.png', 400, 100, 2), {tab: true})).toBe(200);
        await expect(logo.thumbnail).not.toHaveAttribute('src', savedPreview);
        await expect(logo.thumbnail).toHaveCount(1);
        await expect(logo.altText).toHaveValue('');
        await expect(logo.restoreButton).toBeVisible();
        await logo.restoreButton.click();
        await expect(logo.thumbnail).toHaveAttribute('src', savedPreview);
        await expect(logo.altText).toHaveValue('Journal logo');
        await expect(logo.restoreButton).toHaveCount(0);

        // The thumbnail: beside the journal in the site's list of journals,
        // "Thumb" as its description (Rule 21).
        const thumbnail = setup.thumbnail('en');
        expect(await thumbnail.choose(png('thumb.png', 120, 120, 3))).toBe(200);
        await thumbnail.altText.fill('Thumb');
        await setup.save();
        const site = new PublicLook(visitor, 'index');
        await visitor.goto('/index.php/index');
        const siteThumb = site.siteThumbnail(name);
        await expect(siteThumb).toBeVisible({timeout: T});
        await expect(siteThumb).toHaveAttribute('alt', 'Thumb');
        await expect(siteThumb).toHaveAttribute('src', /journalThumbnail_en\.png$/);
        await expect.poll(() => siteThumb.evaluate((i) => i.complete && i.naturalWidth)).toBe(120);

        // "Homepage Image": stretched to the full width of the main column,
        // "Our building" as its description (Rule 18).
        const homepageImage = setup.homepageImage('en');
        expect(await homepageImage.choose(png('home.png', 300, 100, 4))).toBe(200);
        await homepageImage.altText.fill('Our building');
        await setup.save();
        await home.goto();
        const picture = await home.homepageImageShown();
        expect(picture.naturalWidth).toBe(300);
        expect(Math.abs(picture.width - picture.mainWidth), `the picture (${picture.width}) spans the main column (${picture.mainWidth})`).toBeLessThanOrEqual(1);
        expect(picture.width).toBeGreaterThan(300);
        expect(picture.alt).toBe('Our building');

        // "Header Background Image": the picture fills the header's background
        // on the home page and on "About the Journal", and leaves the home
        // page's body (Rule 8); unticked, it is back in the body (Rule 18).
        const theme = await settings.open('theme');
        await theme.box(HEADER_IMAGE_BOX).check();
        await theme.save();
        await home.goto();
        expect((await home.headerLook()).backgroundImage).toMatch(/homepageImage_en\.png/);
        await expect(home.root).toBeAttached();
        await expect(home.homepageImage).toHaveCount(0);
        await home.goto('/about');
        expect((await home.headerLook()).backgroundImage).toMatch(/homepageImage_en\.png/);
        await theme.box(HEADER_IMAGE_BOX).uncheck();
        await theme.save();
        await home.goto();
        await expect(home.homepageImage).toBeVisible();
        expect((await home.headerLook()).backgroundImage).toBe('none');

        // "Page Footer": at the foot of the home page and of "About the
        // Journal", above the application's logo (Rule 22).
        setup = await settings.open('appearance-setup');
        await setup.typeFooter('Footer line');
        await setup.save();
        for (const pathname of ['', '/about']) {
            await home.goto(pathname);
            await expect(home.footerContent).toHaveText(whole('Footer line'));
            await expect(home.footerBrand).toBeVisible();
            expect(await home.footerAboveBrand()).toBe(true);
        }

        // A BMP "Logo" refused: over the saved logo, on the tab loaded again,
        // "logo.bmp" chosen and saved: "Saved" does not show, a notice at the
        // top right says so for a few seconds, and the form's foot reads
        // "Please correct one error." with "Jump to next error" (what the box
        // itself shows is A16's, not read); reloaded, the box
        // shows "logo.png" again, and the visitor's header still shows the
        // logo (Fields, the upload boxes).
        await settings.reload();
        setup = await settings.open('appearance-setup');
        await expect(logo.thumbnail).toHaveAttribute('src', savedPreview);
        await logo.removeButton.click();
        await logo.expectUploadOffered(true);
        expect(await logo.choose(bmp('logo.bmp'))).toBe(200);
        await expect(setup.notSavedNotice).toHaveCount(0);
        const refusedSave = await setup.pressSave();
        await expect(setup.notSavedNotice).toBeVisible();
        expect(refusedSave.status(), 'the save with a BMP logo is refused').toBe(400);
        await expect(setup.errorSummary).toContainText('Please correct one error.');
        await expect(setup.jumpToErrorButton).toBeVisible();
        await expect(setup.savedStatus).toHaveCount(0);
        await expect(setup.notSavedNotice).toHaveCount(0, {timeout: T});
        await expect(setup.errorSummary).toContainText('Please correct one error.');
        await settings.reload();
        setup = await settings.open('appearance-setup');
        await expect(logo.thumbnail).toHaveAttribute('src', savedPreview);
        await expect(logo.altText).toHaveValue('Journal logo');
        await home.goto();
        expect((await home.logoShown()).src).toBe(logoSrc);
        await expect(home.textNameLink).toHaveCount(0);

        // "Logo" replaced by another PNG in one save: "Remove", "logo2.png"
        // with "Journal logo", "Save": the logo's address noted before now
        // opens "logo2.png" (Side effects).
        await logo.removeButton.click();
        await logo.expectUploadOffered(true);
        const logo2 = png('logo2.png', 400, 100, 2);
        expect(await logo.choose(logo2)).toBe(200);
        await logo.altText.fill('Journal logo');
        await setup.save();
        const swapped = await visitor.goto(logoSrc);
        expect(swapped && swapped.status()).toBe(200);
        expect(Buffer.compare(await swapped.body(), logo2.buffer), 'the old address serves logo2.png').toBe(0);

        // "Logo" removed: "Restore Original" shows; saved, the header shows the
        // name again (Rule 20) and the logo's address no longer opens the
        // picture (Side effects).
        await logo.removeButton.click();
        await expect(logo.restoreButton).toBeVisible();
        await setup.save();
        await home.goto();
        await expect(home.textNameLink).toHaveText(whole(name));
        await expect(home.logo).toHaveCount(0);
        const gone = await visitor.goto(logoSrc);
        expect(gone && gone.status()).toBe(404);

        // The thumbnail removed: the journal is still in the site's list,
        // with no picture beside it, "thumb.png" above being the control
        // (Rule 21; its file's address is A20's, not opened).
        await thumbnail.removeButton.click();
        await expect(thumbnail.preview).toHaveCount(0);
        await setup.save();
        await visitor.goto('/index.php/index');
        await expect(site.siteEntry(name)).toHaveCount(1);
        await expect(site.siteEntry(name)).toBeVisible();
        await expect(site.siteEntry(name).locator('img')).toHaveCount(0);
    });

    test('S4: the sidebar: blocks placed, ordered, switched off and removed', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const {manager} = await seedJournal(ojsApi, tag);
        const home = new PublicLook(visitor, tag);
        const page = await actorPage(asUser, manager);
        const settings = new WebsiteSettings(page, tag);
        const plugins = new PluginsTab(page, tag);
        const WEB_FEED = 'Web Feed Plugin';
        const DEVELOPED_BY = '"Developed By" Block';
        const LANGUAGE = 'Language Toggle Block';
        const BLOCK_CLASS = {[WEB_FEED]: 'block_web_feed', [DEVELOPED_BY]: 'block_developed_by'};

        // Control: before the first "Save" the home page has no sidebar
        // (Rules 23, 24).
        await home.goto();
        await expect(home.footer).toBeVisible();
        await expect(home.sidebar).toHaveCount(0);

        // The list as it opens: one box per block, none ticked, no ""Make a
        // Submission" Block" (Rule 23, which claims no order for unticked
        // boxes; CI's fresh box lists them in another order).
        await settings.goto();
        let setup = await settings.open('appearance-setup');
        const opened = await setup.sidebar.read();
        expect(opened.map((r) => r.label).sort()).toEqual([WEB_FEED, 'Information Block', 'Subscription Block', LANGUAGE].sort());
        expect(opened.filter((r) => r.checked)).toEqual([]);

        // A block plugin enabled: the open page's list does not hold its box
        // yet; reloaded, it does, unticked (Rule 23).
        await plugins.goto();
        await expect(plugins.enabledBox('developedbyblockplugin')).not.toBeChecked();
        expect(await plugins.enable('developedbyblockplugin')).toBe(200);
        await expect(plugins.enabledBox('developedbyblockplugin')).toBeChecked();
        setup = await settings.open('appearance-setup');
        await expect.poll(() => setup.sidebar.labels().then((l) => l.sort())).toEqual([WEB_FEED, 'Information Block', 'Subscription Block', LANGUAGE].sort());
        await settings.reload();
        setup = await settings.open('appearance-setup');
        let rows = await setup.sidebar.read();
        expect(rows.map((r) => r.label).sort()).toEqual([WEB_FEED, 'Information Block', 'Subscription Block', LANGUAGE, DEVELOPED_BY].sort());
        expect(rows.every((r) => r.checked === false)).toBe(true);

        // Placed: the ticked boxes first, the unticked after (Rule 23); the
        // visitor's sidebar holds the two blocks in the list's order, nothing
        // for the language block on a one-language journal (Rule 24).
        for (const label of [WEB_FEED, DEVELOPED_BY, LANGUAGE]) await setup.sidebar.box(label).check();
        await setup.save();
        await settings.goto();
        setup = await settings.open('appearance-setup');
        rows = await setup.sidebar.read();
        expect(rows.slice(0, 3).map((r) => r.label).sort()).toEqual([WEB_FEED, DEVELOPED_BY, LANGUAGE].sort());
        expect(rows.map((r) => r.checked)).toEqual([true, true, true, false, false]);
        const placed = rows.slice(0, 3).map((r) => r.label).filter((l) => l !== LANGUAGE);
        await home.reload();
        await expect(home.sidebar).toBeVisible();
        expect(await home.sidebarBlocks()).toEqual(placed.map((l) => BLOCK_CLASS[l]));
        const withSidebar = await home.layout();

        // Dragged to the top by its handle: first in the sidebar (Rules 23, 24).
        await setup.sidebar.dragToTop(DEVELOPED_BY);
        await expect.poll(() => setup.sidebar.labels().then((l) => l[0])).toBe(DEVELOPED_BY);
        await setup.save();
        await home.reload();
        expect(await home.sidebarBlocks()).toEqual(['block_developed_by', 'block_web_feed']);

        // Moved by its up arrow until first: first in the sidebar (Rules 23, 24).
        await expect(setup.sidebar.upArrow(WEB_FEED)).toHaveText(whole(`Increase position of ${WEB_FEED}`));
        expect(await setup.sidebar.moveToTop(WEB_FEED)).toBeGreaterThan(0);
        await setup.save();
        await home.reload();
        expect(await home.sidebarBlocks()).toEqual(['block_web_feed', 'block_developed_by']);

        // Its plugin switched off: the block leaves the visitor's sidebar at
        // once; the open page's list still holds it, the reloaded one does
        // not (Rule 25); the tab is left unsaved.
        await plugins.goto();
        expect(await disablePlugin(page, plugins, 'webfeedplugin')).toBe(200);
        await home.reload();
        expect(await home.sidebarBlocks()).toEqual(['block_developed_by']);
        setup = await settings.open('appearance-setup');
        expect((await setup.sidebar.read())[0]).toEqual({label: WEB_FEED, checked: true});
        await settings.reload();
        setup = await settings.open('appearance-setup');
        expect((await setup.sidebar.labels()).sort()).toEqual([DEVELOPED_BY, 'Information Block', 'Subscription Block', LANGUAGE].sort());

        // Its plugin switched on again: ticked and first again, in the list
        // and in the sidebar (Rule 25).
        await plugins.goto();
        expect(await plugins.enable('webfeedplugin')).toBe(200);
        await settings.goto();
        setup = await settings.open('appearance-setup');
        expect((await setup.sidebar.read())[0]).toEqual({label: WEB_FEED, checked: true});
        await home.reload();
        expect(await home.sidebarBlocks()).toEqual(['block_web_feed', 'block_developed_by']);

        // None ticked: no sidebar on the home page or "About the Journal", the
        // content keeping its width, in the middle of the page (Rule 24).
        for (const row of await setup.sidebar.read()) {
            if (row.checked) await setup.sidebar.box(row.label).uncheck();
        }
        expect((await setup.sidebar.read()).every((r) => r.checked === false)).toBe(true);
        await setup.save();
        for (const pathname of ['', '/about']) {
            await home.goto(pathname);
            await expect(home.footer).toBeVisible();
            await expect(home.sidebar).toHaveCount(0);
            const layout = await home.layout();
            expect(layout.main.width).toBe(withSidebar.main.width);
            expect(Math.abs(layout.main.left - layout.content.left - (layout.content.right - layout.main.right))).toBeLessThanOrEqual(2);
        }
    });

    test("S5: the order of the masthead's roles", async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const person = (suffix, givenName, roles, pastRole) => ({
            username: `${tag}${suffix}`,
            givenName,
            familyName: 'Member',
            roles,
            ...(pastRole ? {pastRoles: [{role: pastRole}]} : {}),
        });
        const {manager} = await seedJournal(ojsApi, tag, {
            users: [
                person('ed', 'Edith', ['editor']),
                person('ex', 'Evan', ['reader'], 'editor'),
                person('se', 'Selma', ['sectionEditor']),
                person('sx', 'Silas', ['reader'], 'sectionEditor'),
                person('eb', 'Ebba', ['editorialBoardMember']),
                person('bx', 'Boris', ['reader'], 'editorialBoardMember'),
            ],
        });
        const EDITOR = 'Journal editor';
        const SECTION_EDITOR = 'Section editor';
        const BOARD = 'Editorial Board Member';
        const PRODUCTION = 'Production editor';
        const LAYOUT = 'Layout Editor';
        const page = await actorPage(asUser, manager);
        const settings = new WebsiteSettings(page, tag);
        const roles = new RolesTab(page, tag);
        const about = new AboutPages(visitor, tag);

        // The list as it opens: three roles, each with a handle and two arrows
        // and no box, no Reviewer role; below, "Reviewers" and its note
        // (Fields, "Editorial Masthead"; Rule 28). Above it the enrollment
        // masthead box, ticked on a new journal; the reviewers box unticked
        // (pkp-lib#13370).
        await settings.goto();
        let masthead = await settings.open('appearance-masthead');
        await expect(masthead.enrollmentBox).toBeChecked();
        await expect(masthead.description).toHaveText(whole(MASTHEAD_DESCRIPTION));
        expect(await masthead.roles.read()).toEqual([
            {label: EDITOR, checked: null},
            {label: SECTION_EDITOR, checked: null},
            {label: BOARD, checked: null},
        ]);
        for (const role of [EDITOR, SECTION_EDITOR, BOARD]) {
            await expect(masthead.roles.handle(role)).toHaveCount(1);
            await expect(masthead.roles.upArrow(role)).toHaveCount(1);
            await expect(masthead.roles.downArrow(role)).toHaveCount(1);
            await expect(masthead.roles.row(role).locator('input')).toHaveCount(0);
        }
        await expect(masthead.reviewersField).toContainText('Reviewers');
        await expect(masthead.reviewersField).toContainText(REVIEWERS_NOTE);
        await expect(masthead.reviewersBox).toHaveCount(1);
        await expect(masthead.reviewersBox).not.toBeChecked();

        // Control: before the tab's first "Save" the masthead page's last role
        // heading is "Editorial Board Member" (Rule 28).
        await about.goto('masthead');
        await expect(about.listHeadings()).toHaveText([EDITOR, SECTION_EDITOR, BOARD].map(whole));

        // A role ticked before the first save: at the place of its permission
        // level, above "Section editor" (Rule 28; Settings bullet 24).
        await roles.setRoleBox(PRODUCTION, MASTHEAD_BOX, true);
        await settings.goto();
        masthead = await settings.open('appearance-masthead');
        let order = await masthead.roles.labels();
        expect(order).toHaveLength(4);
        expect(order.filter((r) => r !== PRODUCTION)).toEqual([EDITOR, SECTION_EDITOR, BOARD]);
        expect(order.indexOf(PRODUCTION)).toBeLessThan(order.indexOf(SECTION_EDITOR));

        // Reordered: "Editorial Board Member" first; the masthead page and the
        // history page head with it, the others in the list's order, a role
        // with no member ("Production editor") having no heading (Rule 28;
        // U07 Rule 14a).
        await masthead.roles.moveToTop(BOARD);
        order = await masthead.roles.labels();
        expect(order[0]).toBe(BOARD);
        await masthead.save();
        const shownRoles = order.filter((r) => r !== PRODUCTION);
        await about.gotoHome();
        await about.chooseFromAboutMenu('Editorial Masthead');
        await expect(about.listHeadings()).toHaveText(shownRoles.map(whole));
        await about.expectHistoryLine();
        await about.historyLink().click();
        // (the page's own heading is U07's, its wording parked there as U07 A6)
        await expect(visitor).toHaveURL(/\/about\/editorialHistory$/);
        await expect(about.listHeadings().first()).toHaveText(whole(BOARD));
        await expect(about.listHeadings()).toHaveText(shownRoles.map(whole));

        // A role ticked after the first save: last in the list (Rule 28;
        // Settings bullet 24).
        await roles.setRoleBox(LAYOUT, MASTHEAD_BOX, true);
        await settings.goto();
        masthead = await settings.open('appearance-masthead');
        expect(await masthead.roles.labels()).toEqual([...order, LAYOUT]);

        // A role unticked and ticked again: with no save of the tab between,
        // it keeps its place, first; with the tab saved while it is away, it
        // comes back last (Rule 28). Then it is moved first again and saved.
        await roles.setRoleBox(BOARD, MASTHEAD_BOX, false);
        await roles.setRoleBox(BOARD, MASTHEAD_BOX, true);
        await settings.goto();
        masthead = await settings.open('appearance-masthead');
        expect(await masthead.roles.labels()).toEqual([...order, LAYOUT]);
        await roles.setRoleBox(BOARD, MASTHEAD_BOX, false);
        await settings.goto();
        masthead = await settings.open('appearance-masthead');
        const withoutBoard = [...order, LAYOUT].filter((l) => l !== BOARD);
        expect(await masthead.roles.labels()).toEqual(withoutBoard);
        await masthead.save();
        await roles.setRoleBox(BOARD, MASTHEAD_BOX, true);
        await settings.goto();
        masthead = await settings.open('appearance-masthead');
        expect(await masthead.roles.labels()).toEqual([...withoutBoard, BOARD]);
        await masthead.roles.moveToTop(BOARD);
        expect(await masthead.roles.labels()).toEqual([BOARD, ...withoutBoard]);
        await masthead.save();

        // "Present a masthead based on user enrollments" unticked: "Editorial
        // Board Member" one down, to second; the box unticked, the list and
        // "Reviewers" leave the tab before any save; saved and reloaded, the
        // box is still unticked and the list not on the tab (Fields,
        // "Editorial Masthead"; Rule 28a; Settings bullet 15a).
        await masthead.roles.downArrow(BOARD).click();
        await expect.poll(() => masthead.roles.labels().then((l) => l.indexOf(BOARD)), {timeout: T}).toBe(1);
        const movedOrder = await masthead.roles.labels();
        const saves = countSaves(page);
        await masthead.enrollmentBox.uncheck();
        await expect(masthead.enrollmentBox).not.toBeChecked();
        await expect(masthead.rolesField).toHaveCount(0);
        await expect(masthead.reviewersField).toHaveCount(0);
        await expect(masthead.enrollmentField).toBeVisible();
        expect(saves).toHaveLength(0);
        await masthead.save();
        expect(saves).toHaveLength(1);
        await settings.reload();
        masthead = await settings.open('appearance-masthead');
        await expect(masthead.enrollmentBox).not.toBeChecked();
        await expect(masthead.enrollmentField).toBeVisible();
        await expect(masthead.rolesField).toHaveCount(0);
        await expect(masthead.reviewersField).toHaveCount(0);

        // Ticked again: the list is back in the order saved with the box
        // unticked, "Editorial Board Member" second; saved, the visitor's
        // masthead headings follow the list's order, the roles with no member
        // left out (same-level roles have no fixed order, A14: the order is
        // the list's as read) (Rule 28a).
        await masthead.enrollmentBox.check();
        await expect(masthead.rolesField).toBeVisible();
        await expect.poll(() => masthead.roles.labels(), {timeout: T}).toEqual(movedOrder);
        await expect(masthead.reviewersField).toBeVisible();
        await masthead.save();
        await about.goto('masthead');
        await expect(about.listHeadings()).toHaveText(movedOrder.filter((r) => r !== PRODUCTION && r !== LAYOUT).map(whole));

        // "Enable listing of reviewers on the masthead": ticked and saved,
        // still ticked after a reload (Fields, "Editorial Masthead"; Settings
        // bullet 15b).
        await expect(masthead.reviewersBox).not.toBeChecked();
        await masthead.reviewersBox.check();
        await masthead.save();
        await settings.reload();
        masthead = await settings.open('appearance-masthead');
        await expect(masthead.reviewersBox).toBeChecked();
        await expect(masthead.enrollmentBox).toBeChecked();
    });

    test('S6: the "Lists" tab: refused numbers, then one entry a page', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const {manager} = await seedJournal(ojsApi, tag, {
            users: [{username: `${tag}au`, givenName: 'Ada', familyName: 'Author', roles: ['author']}],
            categories: [{path: 'arts', title: 'Arts'}],
        });
        const titles = [];
        for (const [n, daysBack] of [30, 20, 10].entries()) {
            const title = `Article ${n + 1} ${tag}`;
            await ojsApi.createSubmission({
                tag: `${tag}a${n + 1}`,
                context: tag,
                submitter: `${tag}au`,
                title,
                submitted: true,
                published: true,
                datePublished: daysAgo(daysBack).toISOString().slice(0, 10),
                categories: ['arts'],
            });
            titles.push(title);
        }
        const home = new PublicLook(visitor, tag);
        const page = await actorPage(asUser, manager);
        const settings = new WebsiteSettings(page, tag);

        // As it opens: 25 and 10 (Fields, "Lists").
        await settings.goto();
        let lists = await settings.open('lists');
        await expect(lists.itemsPerPage).toHaveValue('25');
        await expect(lists.pageLinks).toHaveValue('10');

        // Refused: emptied, "This field is required." and nothing sent; "0"
        // and "-1" "This must be at least 1."; "abc" and "2.5" "This is not a
        // valid integer."; "0" in "Page links" "This must be at least 1."
        // (Fields, "Lists").
        const saves = countSaves(page);
        await lists.itemsPerPage.fill('');
        await lists.saveButton.click();
        await expect(lists.errorUnder('itemsPerPage')).toHaveText(whole(REQUIRED));
        expect(saves).toHaveLength(0);
        for (const [value, message] of [['0', AT_LEAST_ONE], ['-1', AT_LEAST_ONE], ['abc', NOT_INTEGER], ['2.5', NOT_INTEGER]]) {
            await lists.itemsPerPage.fill(value);
            const answer = await lists.pressSave();
            expect(answer.status(), `"${value}" is refused`).toBe(400);
            await expect(lists.errorUnder('itemsPerPage')).toHaveText(whole(message));
        }
        await lists.itemsPerPage.fill('25');
        await lists.pageLinks.fill('0');
        expect((await lists.pressSave()).status()).toBe(400);
        await expect(lists.errorUnder('numPageLinks')).toHaveText(whole(AT_LEAST_ONE));
        await expect(lists.errorUnder('itemsPerPage')).toHaveCount(0);

        // No upper limit (Fields, "Lists").
        await lists.itemsPerPage.fill('100000');
        await lists.pageLinks.fill('100000');
        await lists.save();

        // One a page: saved, and read back after a reload (Rule 2).
        await lists.itemsPerPage.fill('1');
        await lists.pageLinks.fill('3');
        await lists.save();
        await settings.reload();
        lists = await settings.open('lists');
        await expect(lists.itemsPerPage).toHaveValue('1');
        await expect(lists.pageLinks).toHaveValue('3');

        // A category's page, one article a page: "Next" alone, then both
        // links, then "Previous" alone, each article met once (Rules 29, 30;
        // U08 Rule 24).
        await home.goto('/catalog/category/arts');
        await expect(home.heading).toHaveText(whole('Arts'));
        const seen = [];
        for (const [previous, next] of [[0, 1], [1, 1], [1, 0]]) {
            if (seen.length) await home.turnPage('next');
            const listed = await home.listedTitles();
            expect(listed).toHaveLength(1);
            seen.push(...listed);
            await expect(home.pagination).toBeVisible();
            await expect(home.previousLink).toHaveCount(previous);
            await expect(home.nextLink).toHaveCount(next);
            if (previous) await expect(home.previousLink).toHaveText(whole('Previous'));
            if (next) await expect(home.nextLink).toHaveText(whole('Next'));
        }
        expect([...seen].sort()).toEqual([...titles].sort());

        // "Page links" at 3: one role on the "Roles" list with "1 2 3" under
        // it; on page 3 "2 3 4", the current one in the middle (Rules 29, 30).
        const roles = new RolesTab(page, tag);
        await roles.goto({row: null});
        await expect(roles.rows).toHaveCount(1);
        await expect(roles.pageNumbers).toHaveText(['1', '2', '3']);
        await expect(roles.currentPageNumber).toHaveText('1');
        await roles.pressPageNumber(3);
        await expect(roles.pageNumbers).toHaveText(['2', '3', '4']);
        await expect(roles.currentPageNumber).toHaveText('3');
        await expect(roles.rows).toHaveCount(1);

        // "Page links" at 2: "1 2", and on page 2 still "1 2", one number
        // before the current page's and none after it (Rule 30).
        await settings.goto();
        lists = await settings.open('lists');
        await lists.pageLinks.fill('2');
        await lists.save();
        await roles.goto({row: null});
        await expect(roles.pageNumbers).toHaveText(['1', '2']);
        await expect(roles.currentPageNumber).toHaveText('1');
        await roles.pressPageNumber(2);
        await expect(roles.pageNumbers).toHaveText(['1', '2']);
        await expect(roles.currentPageNumber).toHaveText('2');

        // Control: Settings › Users & Roles › "Users" still lists every user
        // of the journal on one page (Rule 29): the manager, the author and
        // the site's administrator.
        await page.goto(`/index.php/${tag}/management/settings/access`);
        const users = page.getByRole('table', {name: /Current Users/});
        await expect(users).toBeVisible({timeout: T});
        for (const who of [`${tag}mg@mail.test`, `${tag}au@mail.test`, 'admin@mail.test']) {
            await expect(users.getByRole('row').filter({hasText: who})).toHaveCount(1);
        }
        await expect(users.locator('tbody tr')).toHaveCount(3);
    });

    test('S7: date formats, from the tab to the public pages', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const {manager} = await seedJournal(ojsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA']},
            enableAnnouncements: true,
            numAnnouncementsHomepage: 1,
            announcements: [{title: 'Call for papers'}],
            users: [
                {username: `${tag}au`, givenName: 'Ada', familyName: 'Author', roles: ['author']},
                {username: `${tag}rv`, givenName: 'Rita', familyName: 'Reviewer', roles: ['externalReviewer']},
            ],
        });
        const reviewed = await ojsApi.createSubmission({
            tag: `${tag}s1`,
            context: tag,
            submitter: `${tag}au`,
            title: 'Reviewed article',
            submitted: true,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: `${tag}rv`, status: 'completed'}]}],
        });
        const decided = await ojsApi.createSubmission({
            tag: `${tag}s2`,
            context: tag,
            submitter: `${tag}au`,
            title: 'Decided article',
            submitted: true,
            decisions: ['sendExternalReview'],
        });
        // The editorial pages, on the server's own clock (the "Date & Time"
        // tab's page below is pinned to the example's). The second
        // submission's Author is sent a decision, recorded on screen (given).
        const desk = await actorPage(asUser, manager);
        const workflow = new WorkflowPage(desk, tag);
        await workflow.gotoEditorial(decided.submissionId);
        await workflow.clickRequestRevisions();
        const decision = new DecisionPage(desk);
        await decision.expectOpen('Request Revisions');
        await decision.completeAll();
        const {y, m, d} = today();
        const home = new PublicLook(visitor, tag);
        const english = new PublicLook(visitor, tag, {locale: 'en'});
        const french = new PublicLook(visitor, tag, {locale: 'fr_CA'});
        const page = await actorPage(asUser, manager);
        await page.clock.setFixedTime(EXAMPLE_MOMENT);
        const settings = new WebsiteSettings(page, tag);

        // Control: before the first "Save" the announcement's date reads in
        // the default "Date (Short)" (Fields, "Date & Time"; Rule 31).
        await home.goto();
        await expect(home.announcementDate).toHaveText(whole(`${y}-${m}-${d}`));

        // The tab as it opens: five groups, each choice but "Custom" written
        // as the browser's today, the defaults chosen (Fields, "Date & Time").
        await settings.goto();
        const dt = await settings.open('dateTime');
        await expect(dt.form).toContainText('Date and Time Formats');
        await expect(dt.form).toContainText('Choose the preferred format for dates and times. A custom format can be entered using the special format characters.');
        await expect(dt.form.getByRole('link', {name: 'format characters', exact: true})).toHaveCount(1);
        const groups = {
            dateFormatLong: ['Date', ['September 24, 2026', 'September 24 2026', '24 September 2026', '2026 September 24', 'Custom'], 'September 24, 2026'],
            dateFormatShort: ['Date (Short)', ['2026-09-24', '24-09-2026', '09/24/2026', '24.09.2026', 'Custom'], '2026-09-24'],
            timeFormat: ['Time', ['15:05', '03:05 PM', '3:05PM', 'Custom'], '03:05 PM'],
            datetimeFormatLong: ['Date & Time', ['September 24, 2026 - 03:05 PM', 'Custom'], 'September 24, 2026 - 03:05 PM'],
            datetimeFormatShort: ['Date & Time (Short)', ['2026-09-24 03:05 PM', 'Custom'], '2026-09-24 03:05 PM'],
        };
        for (const [field, [legend, labels, chosen]] of Object.entries(groups)) {
            expect(await dt.legend(field)).toBe(legend);
            expect((await dt.choices(field)).map((c) => c.label)).toEqual(labels);
            expect(await dt.chosen(field)).toBe(chosen);
        }

        // The combined choices follow "Date (Short)" and "Date", there and
        // back (Rule 32).
        await dt.choice('dateFormatShort', '24.09.2026').check();
        await expect.poll(() => dt.choices('datetimeFormatShort')).toEqual([
            {label: '24.09.2026 03:05 PM', checked: true},
            {label: 'Custom', checked: false},
        ]);
        await dt.choice('dateFormatShort', '2026-09-24').check();
        await expect.poll(() => dt.choices('datetimeFormatShort')).toEqual([
            {label: '2026-09-24 03:05 PM', checked: true},
            {label: 'Custom', checked: false},
        ]);
        await dt.choice('dateFormatShort', '24.09.2026').check();
        await dt.choice('dateFormatLong', '24 September 2026').check();
        await expect.poll(() => dt.choices('datetimeFormatLong')).toEqual([
            {label: '24 September 2026 - 03:05 PM', checked: true},
            {label: 'Custom', checked: false},
        ]);
        await dt.save();

        // The visitor's dates: the announcement's date in the chosen "Date
        // (Short)" (Rule 31).
        await home.reload();
        await expect(home.announcementDate).toHaveText(whole(`${d}.${m}.${y}`));

        // Statistics by day: "Daily" writes the days in the saved "Date", the
        // last one yesterday (Rule 31).
        const statistics = new StatisticsPage(desk, tag);
        await statistics.goto();
        const days = await statistics.chooseDaily();
        for (const day of days) expect(day).toMatch(new RegExp(`^\\d{1,2} (${MONTH_NAMES.join('|')}) \\d{4}$`));
        const yesterday = daysAgo(1);
        expect(days).toContain(`${yesterday.getUTCDate()} ${MONTH_NAMES[yesterday.getUTCMonth()]} ${yesterday.getUTCFullYear()}`);

        // A completed review: "Completed: …" in the "Read Review" window and
        // every date of the row's "History" are in the saved "Date & Time
        // (Short)" (Rule 31).
        const DAY = `${d}\\.${m}\\.${y}`;
        const MOMENT = `${DAY} \\d{2}:\\d{2} [AP]M`;
        await workflow.gotoEditorial(reviewed.submissionId);
        const reviewerRow = workflow.reviewerRow('Rita Reviewer');
        const reading = await openReadReview(desk, reviewerRow);
        await expect(reading.getByText(/^\s*Completed:/).first()).toHaveText(new RegExp(`^\\s*Completed:\\s*${MOMENT}\\s*$`));
        await closeSideWindow(reading);
        const history = await openReviewHistory(desk, reviewerRow);
        const lines = await historyLines(history);
        expect(lines.length).toBeGreaterThan(0);
        for (const line of lines) expect(line).toMatch(new RegExp(`^${MOMENT} \\S`));
        expect(lines.some((line) => /Completed$/.test(line))).toBe(true);

        // The author's "Notifications": the decision's email carries its date
        // the same way, in the list and in the email it opens (Rule 31).
        const authorPage = await actorPage(asUser, `${tag}au`);
        const authorWorkflow = new WorkflowPage(authorPage, tag);
        await authorWorkflow.gotoAuthor(decided.submissionId);
        await expect(authorWorkflow.notificationsHeading()).toBeVisible({timeout: T});
        const letter = authorWorkflow.notificationsList().getByRole('listitem');
        await expect(letter).toHaveCount(1);
        await expect(letter).toHaveText(new RegExp(`${MOMENT}\\s*$`));
        const letterDate = (await letter.innerText()).match(new RegExp(MOMENT))[0];
        await letter.locator('a').first().click();
        const email = authorPage.getByRole('dialog', {name: 'Notifications', exact: true});
        await expect(email).toBeVisible({timeout: T});
        await expect(email.getByText(letterDate, {exact: true})).toBeVisible();

        // French for visitors alone: the tab has no "French" button and no
        // French choices beside the English ones; the French home page keeps
        // the installation's default "Date (Short)" though "24.09.2026" is
        // saved (Rule 3b; Settings bullets 26, 27).
        await expect(dt.group('dateFormatShort', 'en')).toBeVisible();
        await expect(dt.languageButton('French')).toHaveCount(0);
        await expect(dt.group('dateFormatShort', 'fr_CA')).toHaveCount(0);
        await french.goto();
        await expect(visitor.locator('html')).toHaveAttribute('lang', /^fr/);
        await expect(french.announcementDate).toHaveText(whole(`${y}-${m}-${d}`));

        // "Custom": the dates print in the typed pattern (Rule 33), read on
        // the English page (the French visit switched the visitor's language).
        await dt.custom('dateFormatShort').check();
        await dt.customBox('dateFormatShort').fill('d/m/Y');
        await dt.save();
        await english.goto();
        await expect(visitor.locator('html')).toHaveAttribute('lang', /^en/);
        await expect(english.announcementDate).toHaveText(whole(`${d}/${m}/${y}`));
    });

    test('S8: a journal in two languages', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const {manager} = await seedJournal(ojsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            enableAnnouncements: true,
            numAnnouncementsHomepage: 1,
            announcements: [{title: 'Call for papers'}],
        });
        const {y, m, d} = today();
        const english = new PublicLook(visitor, tag, {locale: 'en'});
        const french = new PublicLook(visitor, tag, {locale: 'fr_CA'});
        const page = await actorPage(asUser, manager);
        await page.clock.setFixedTime(EXAMPLE_MOMENT);
        const settings = new WebsiteSettings(page, tag, {locale: 'en'});

        // Control: before the first "Save" the English page's foot holds no
        // footer text, only the application's logo (Fields, "Setup").
        await english.goto();
        await expect(english.footerBrand).toBeVisible();
        await expect(english.footerContent).toHaveCount(0);

        // A French footer alone: shown on the English page and on the French
        // one (Rule 3).
        await settings.goto();
        const setup = await settings.open('appearance-setup');
        await setup.showLanguage('French');
        await setup.typeFooter('Pied de page', 'fr_CA');
        expect(await setup.richContent(setup.footerId('en'))).toBe('');
        await setup.save();
        await english.goto();
        await expect(english.footerContent).toHaveText(whole('Pied de page'));
        await french.goto();
        await expect(french.footerContent).toHaveText(whole('Pied de page'));

        // Both languages: each page its own (Rule 3).
        await setup.typeFooter('English footer', 'en');
        await setup.save();
        await english.goto();
        await expect(english.footerContent).toHaveText(whole('English footer'));
        await french.goto();
        await expect(french.footerContent).toHaveText(whole('Pied de page'));

        // An English logo alone: the French page's header shows it, with its
        // English description (Rule 3).
        const logo = setup.logo('en');
        expect(await logo.choose(png('logo.png', 400, 60, 5))).toBe(200);
        await logo.altText.fill('Journal logo');
        await expect(setup.logo('fr_CA').preview).toHaveCount(0);
        await setup.save();
        await french.goto();
        expect((await french.logoShown()).alt).toBe('Journal logo');

        // Dates per language: a French "Date (Short)" of "24.09.2026" prints
        // on the French page only (Rule 3a).
        const dt = await settings.open('dateTime');
        await dt.showLanguage('French');
        await dt.choice('dateFormatShort', '24.09.2026', 'fr_CA').check();
        await expect(dt.choice('dateFormatShort', '24.09.2026', 'fr_CA')).toBeChecked();
        await expect(dt.choice('dateFormatShort', '2026-09-24', 'en')).toBeChecked();
        await dt.save();
        await french.goto();
        await expect(french.announcementDate).toHaveText(whole(`${d}.${m}.${y}`));
        await english.goto();
        await expect(english.announcementDate).toHaveText(whole(`${y}-${m}-${d}`));
    });

    test('S9: a journal whose first issue is not published yet: no articles and no categories on its home page', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const issue = {volume: 1, number: 1, year: 2026};
        const ISSUE_NAME = 'Vol. 1 No. 1 (2026)';
        const titles = ['Tide tables', 'River mouths'];
        const {manager} = await seedJournal(ojsApi, tag, {
            users: [{username: `${tag}au`, givenName: 'Ada', familyName: 'Author', roles: ['author']}],
            categories: [
                {path: 'arts', title: 'Arts'},
                {path: 'science', title: 'Science'},
            ],
            issues: [issue],
        });
        for (const [n, title] of titles.entries()) {
            await ojsApi.createSubmission({
                tag: `${tag}a${n}`,
                context: tag,
                submitter: `${tag}au`,
                title,
                submitted: true,
                published: true,
                issue,
                categories: ['arts'],
            });
        }
        const home = new PublicLook(visitor, tag);
        const page = await actorPage(asUser, manager);
        const settings = new WebsiteSettings(page, tag);

        // The "Theme" tab: its fields, none of which chooses what the home
        // page lists (Rule 10).
        await settings.goto();
        const theme = await settings.open('theme');
        expect(await theme.fieldLabels()).toEqual(THEME_FIELDS);

        // The home page: neither article, no "Current Issue", no link to a
        // category; nothing between the header and the footer (Rules 12, 13,
        // 15). The published issue below is the control of the reads.
        const categoryLinks = visitor.getByRole('link', {name: /^\s*(Arts|Science)\s*$/});
        await home.goto();
        await expect(home.footer).toBeVisible();
        expect(await home.homeParts()).toEqual([]);
        expect(await home.pageBodyText()).toBe('');
        await expect(home.currentIssue).toHaveCount(0);
        await expect(categoryLinks).toHaveCount(0);

        // The issue published on screen: "Current Issue" with its name and
        // both articles; still no link to a category (Rules 13, 14, 15).
        await new IssuesScreen(page, tag).publish(ISSUE_NAME);
        await home.reload();
        await expect(home.currentIssueHeading).toHaveText(whole('Current Issue'));
        await expect(home.currentIssueTitle).toHaveText(whole(ISSUE_NAME));
        await expect(home.currentIssueArticles).toHaveCount(2);
        expect((await home.currentIssueArticles.locator('.title').allInnerTexts()).map((t) => t.trim()).sort()).toEqual([...titles].sort());
        await expect(categoryLinks).toHaveCount(0);

        // Control: the category's page is there for visitors (Rules 15, 29).
        const answer = await home.goto('/catalog/category/arts');
        expect(answer.status()).toBe(200);
        await expect(home.heading).toHaveText(whole('Arts'));
    });

    test('S10: a journal with a current issue, then not published online', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const {manager} = await seedJournal(ojsApi, tag, {issues: [{volume: 1, number: 1, year: 2026, published: true}]});
        const home = new PublicLook(visitor, tag);
        const page = await actorPage(asUser, manager);

        // The home page: "Current Issue", its name, no article, "View All
        // Issues" to the archive (Rule 14).
        await home.goto();
        await expect(home.currentIssueHeading).toHaveText(whole('Current Issue'));
        await expect(home.currentIssueTitle).toHaveText(whole('Vol. 1 No. 1 (2026)'));
        await expect(home.currentIssueArticles).toHaveCount(0);
        await expect(home.viewAllIssues).toHaveText(whole('View All Issues'));
        await home.viewAllIssues.click();
        await expect(visitor).toHaveURL(new RegExp(`/index\\.php/${tag}/issue/archive$`));
        await expect(home.heading).toHaveText(whole('Archives'));

        // Control: the choice made and the tab not yet saved, the home page
        // still shows "Current Issue" (Rules 2, 14).
        const save = await choosePublishingMode(page, tag, 'none');
        await home.goto();
        await expect(home.currentIssueHeading).toHaveText(whole('Current Issue'));

        // Not published online: "Current Issue" is gone (Rule 14; Settings
        // bullet 25).
        await save();
        await home.reload();
        await expect(home.root).toBeAttached();
        await expect(home.footer).toBeVisible();
        await expect(home.currentIssue).toHaveCount(0);
    });

    test("S11: an article's page: the downloads chart and a style sheet's headings", async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const issue = {volume: 1, number: 1, year: 2026};
        const {manager} = await seedJournal(ojsApi, tag, {
            users: [{username: `${tag}au`, givenName: 'Ada', familyName: 'Author', roles: ['author']}],
            issues: [{...issue, published: true}],
        });
        const now = new Date();
        const lastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15));
        const TITLE = 'Tide tables';
        const article = await ojsApi.createSubmission({
            tag: `${tag}a`,
            context: tag,
            submitter: `${tag}au`,
            title: TITLE,
            abstract: 'An abstract about tides.',
            submitted: true,
            published: true,
            // Two months ago: the chart counts no month before the article's
            // own publication.
            datePublished: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 15)).toISOString().slice(0, 10),
            issue,
            galleys: [{label: 'PDF', file: 'article.pdf'}],
            usage: [{date: lastMonth.toISOString().slice(0, 10), fileViews: [3]}],
        });
        const articlePath = `/article/view/${article.submissionId}`;
        const look = new PublicLook(visitor, tag);
        const page = await actorPage(asUser, manager);
        const settings = new WebsiteSettings(page, tag);

        // Control: before the two saves neither page has a red heading, and
        // the article's page no "Downloads" section (Rules 9, 26). The greys
        // are kept for the comparison below.
        await look.goto();
        const homeBefore = await look.headingLooks();
        expect(homeBefore.map((h) => h.text)).toEqual(expect.arrayContaining(['Current Issue', 'Articles']));
        expect(homeBefore.map((h) => h.colour)).not.toContain(RED);
        const homeSection = await look.headingColour('Articles');
        await look.goto(articlePath);
        await expect(look.heading).toHaveText(whole(TITLE));
        await expect(look.downloadsChart).toHaveCount(0);
        const articleBefore = await look.headingLooks();
        expect(articleBefore.map((h) => h.text)).toEqual(expect.arrayContaining([TITLE, 'Abstract', 'Published', 'Issue', 'Section']));
        expect(articleBefore.map((h) => h.colour)).not.toContain(RED);

        // The chart chosen: a section headed "Downloads" with a bar chart
        // (Rule 9).
        await settings.goto();
        const theme = await settings.open('theme');
        await theme.choice(BAR_CHART).check();
        await theme.save();
        await look.reload();
        await expect(look.downloadsChart).toHaveCount(1);
        await expect(look.downloadsHeading).toHaveText(whole('Downloads'));
        const chart = await look.chartRead();
        expect(chart.type).toBe('bar');
        expect(chart.values.slice(-2)).toEqual([3, 0]);

        // Its months: twelve, no year beside them, the current one last, and
        // nothing to press beside the chart (Rule 9).
        const month = await visitor.evaluate(() => new Date().getMonth());
        expect(chart.months).toEqual([...MONTHS.slice(month + 1), ...MONTHS.slice(0, month + 1)]);
        await expect(look.downloadsControls).toHaveCount(0);

        // A bar: last month's, pointed at, shows the month and its downloads
        // (Rule 9).
        expect(await look.pointAtMonth(10)).toEqual({title: chart.months[10], lines: ['All Downloads: 3']});

        // The style sheet on the article's page: its title and "Abstract" red,
        // "Published", "Issue" and "Section" the grey they were (Rule 26).
        const advanced = await settings.open('advanced');
        expect(await advanced.styleSheet.choose(RED_RULE)).toBe(200);
        await advanced.save();
        await look.reload();
        for (const text of [TITLE, 'Abstract']) expect(await look.headingColour(text), text).toBe(RED);
        for (const text of ['Published', 'Issue', 'Section']) {
            const before = articleBefore.find((h) => h.text === text);
            expect(await look.headingColour(text), text).toBe(before && before.colour);
        }

        // The style sheet on the home page: "Current Issue" red, the section
        // heading "Articles" the grey it was (Rule 26).
        await look.goto();
        expect(await look.headingColour('Current Issue')).toBe(RED);
        expect(await look.headingColour('Articles')).toBe(homeSection);
    });
});
