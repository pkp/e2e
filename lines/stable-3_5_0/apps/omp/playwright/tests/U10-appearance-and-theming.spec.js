// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U10-appearance-and-theming.spec.js
 *
 * Appearance & theming — the OMP suite of stable-3_5_0: one test per
 * canonical scenario the spec runs on a press (scenarios 1–8 and 11; 9 and
 * 10 are {OJS}), in the press's own vocabulary: Press Manager, "About the
 * Press", "Press style sheet", "Press thumbnail", "Press Summary", "Press
 * editor", "Series editor", "Monographs", "Synopsis". The {OJS} and {OPS}
 * bullets of scenarios 6, 7 and 11 cost the press no assertion.
 * Spec: lines/stable-3_5_0/docs/specs/U10-appearance-and-theming.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is
 * the record of everything else left out):
 * - 🐞 A1, A3, A4, A5, A7, A8, A9, A11, A12, A15, A16, A17, A18, A20, A22,
 *   A23, A24, A26, A27, A28, A29, A30 and ❓ A2, A10, A14, A19, OMP3. Where
 *   a scenario meets one, the test goes round it: S3 reads the homepage
 *   image's size and never its description (A1), saves every logo with its
 *   "Alternate text" (A2), reads a refused BMP "Logo" in the notice and the
 *   form's foot and never under the box (A16), and never opens the removed
 *   thumbnail's address (A20); S4 and S5 press the arrows by their own
 *   markup (A3), and S4 never saves "Setup" while a placed block's plugin is
 *   off (A4); S1 never opens the removed style sheet's address (A5); S2
 *   drops its refused files and never picks them through "Upload File" (A7,
 *   A15), and replaces the favicon by one of the same type (A22); S5
 *   compares roles of one level with the list's order as read, never a fixed
 *   order (A14). S7 and S8 read the default French date (A13 ❓) as the
 *   scenarios write it.
 *
 * Seeding: scenario endpoints only (footnote sc). Every scenario runs on
 * its own scratch press with a throwaway Press Manager, because every
 * scenario changes a setting (A1 of PRINCIPLES). S1 seeds the "Press
 * Summary" text (`context.description`); S5 a current and a former member of
 * each masthead role (`users[]`, `pastRoles[]`); S6 the category "Arts" and
 * three published books in it with a publication day each, which its page
 * lists at once, with no queued job run; S7 and S8 announcements on with
 * "Display on Homepage" at 1 and one announcement, S7 with French under "UI"
 * alone (`context.supportedLocales`), a published book with a chapter that
 * has a page of its own (`chapters[]`) and a submission in review whose
 * reviewer has completed the review (`reviewRounds[]`), S8 with French under
 * "UI" and "Forms" (`supportedFormLocales`) and a published book; S11 a book
 * with an abstract and a PDF downloaded three times last month
 * (`publicationFormats[]`, `usage[]`), published before that month, since
 * the chart counts from the publication day. Every setting is driven on
 * screen, as the scenarios say; the files are made in the test. The Site
 * Administrator of S2 is `admin`.
 *
 * Signed-out reads run in a second browser context with an empty storage
 * state (patterns.md, parallel lesson 8); every actor gets its own `asUser`
 * context. Every absence is a settled read paired with a positive control
 * taken the same way. The "Date & Time" labels follow the browser's clock,
 * so S7 pins the manager's clock at today 15:05 on the page that drives the
 * tab and computes the expected strings from today (the server's day on
 * this machine). Everything runs in the parallel `omp` project.
 */
const zlib = require('zlib');
const {test: base, expect} = require('../support/fixtures.js');
const {
    WebsiteSettings,
    SettingsWizard,
    PublicLook,
    EditorialLook,
    StatisticsPage,
    disablePlugin,
    tooBig,
    WRONG_TYPE,
} = require('../../../../shared/playwright/pages/AppearancePages.js');
const {AboutPages, RolesTab} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {PluginsTab} = require('../../../../shared/playwright/pages/CustomContentPages.js');
const {DecisionWorkflow, openReadReview} = require('../pages/ReviewStagePages.js');

const T = 30_000;

const SUMMARY = 'A journal for testing.';
const ABOUT_PRESS = 'About the Press';
const ALT_GUIDANCE =
    'Describe this image for visitors viewing the site in a text-only browser or with assistive devices. Example: "Our editor speaking at the PKP conference."';
const REVIEWERS_NOTE = 'Reviewers who completed a review in the previous calendar year will be credited in a standardized format to maintain uniformity and ensure easy discoverability in this section.';
const MASTHEAD_INTRO = 'Define the order of masthead roles for public display.';
const CONSIDER = 'Consider role in masthead list';
const RED = 'rgb(255, 0, 0)';
const NAVY = 'rgb(0, 0, 128)';
const TOO_BIG = tooBig('3MiB', '2MiB');
const THEME_FIELDS = ['Theme', 'Typography', 'Press Summary', 'Header Background Image', 'Colour', 'Show Series', 'Usage statistics display options'];
const PRESS_BLOCKS = ['Browse Block', 'Information Block', 'Language Toggle Block', 'Web Feed Plugin'];
const LORA_OPEN_SANS = 'Lora/Open Sans: A complimentary pairing with serif headings and sans-serif body text.';
const BOARD = 'Editorial Board Member';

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
    return `u10${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A scratch press with a throwaway Press Manager (and any further users and keys). */
async function seedPress(ompApi, tag, extra = {}) {
    const {users = [], context = {}, ...rest} = extra;
    const name = `U10 press ${tag}`;
    const answer = await ompApi.createContext({
        tag,
        context: {name, ...context},
        users: [{username: `${tag}mg`, givenName: 'Mona', familyName: 'Manager', email: `${tag}mg@mail.test`, roles: ['manager']}, ...users],
        ...rest,
    });
    return {manager: `${tag}mg`, name, answer};
}

/** A page of an actor's own signed-in browser context. */
async function actorPage(asUser, username) {
    return (await asUser(username)).newPage();
}

/** The press's Settings › Website, opened afresh on a side tab; returns the tab's form. */
async function openTab(website, key) {
    await website.goto();
    return website.open(key);
}

/** An escaped whole-text pattern. */
function exactly(text) {
    return new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
}

/** The relative luminance (0 dark … 1 light) of an `rgb(…)` string. */
function luminance(rgb) {
    const [r, g, b] = (String(rgb).match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number).map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Count the settings saves a page sends from now on. */
function countSaves(page) {
    const sent = [];
    page.on('request', (r) => {
        if (/\/api\/v1\/contexts\/\d+/.test(r.url()) && r.method() !== 'GET') sent.push(r.url());
    });
    return sent;
}

/** Open the manager's Dashboard and read its look. */
async function dashboardLook(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/dashboard`);
    await expect(page.locator('h1, h2').filter({visible: true}).first()).toBeVisible({timeout: T});
    return new EditorialLook(page).read();
}

/**
 * Choose "History" from the menu of a reviewer's row and return the window's
 * lines, each opening with its date.
 */
async function reviewHistoryLines(page, row) {
    await row.getByRole('button', {name: 'More Actions'}).click();
    await page.getByRole('menuitem', {name: 'History', exact: true}).click();
    const lines = page.getByRole('dialog').locator('.pkp_review_history > div');
    await expect(lines.first()).toBeVisible({timeout: T});
    return (await lines.allInnerTexts()).map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/** Today's date (or `offset` days from it) in the patterns the tab offers (the server runs on this machine's day). */
function today(offset = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const pad = (n) => String(n).padStart(2, '0');
    const F = d.toLocaleString('en-US', {month: 'long'});
    const frF = d.toLocaleString('fr-FR', {month: 'long'});
    const [Y, m, j, dd] = [d.getFullYear(), pad(d.getMonth() + 1), d.getDate(), pad(d.getDate())];
    return {
        date: d,
        long: `${F} ${j}, ${Y}`, // F j, Y
        longNoComma: `${F} ${j} ${Y}`, // F j Y
        longDayFirst: `${j} ${F} ${Y}`, // j F Y
        longYearFirst: `${Y} ${F} ${j}`, // Y F j
        frLong: `${frF} ${j}, ${Y}`, // F j, Y in French (A13)
        frLongDayFirst: `${j} ${frF} ${Y}`, // j F Y in French
        short: `${Y}-${m}-${dd}`, // Y-m-d
        shortDashes: `${dd}-${m}-${Y}`, // d-m-Y
        shortUs: `${m}/${dd}/${Y}`, // m/d/Y
        shortDots: `${dd}.${m}.${Y}`, // d.m.Y
        shortSlash: `${dd}/${m}/${Y}`, // d/m/Y
    };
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

/** A w×h RGB PNG of one colour. */
function png(w, h, [r, g, b]) {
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
        for (let x = 0; x < w; x++) {
            const o = y * (w * 3 + 1) + 1 + x * 3;
            raw[o] = r;
            raw[o + 1] = g;
            raw[o + 2] = b;
        }
    }
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/** A w×h 24-bit BMP picture of one colour. */
function bmp(w, h, [r, g, b]) {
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

/** A minimal baseline JPEG (1×1). */
const JPEG = Buffer.from(
    '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
    'base64'
);

const FILES = {
    // A comment block and a `:root` rule first, then every heading red (S1).
    css: {
        name: 'red-headings.css',
        mimeType: 'text/css',
        buffer: Buffer.from('/*\n * red-headings.css\n * U10 S1: a comment block first\n */\n:root {\n  --u10-accent: #ff0000;\n}\nh1, h2, h3, h4, h5, h6 { color: red; }\n'),
    },
    picture: {name: 'picture.png', mimeType: 'image/png', buffer: png(40, 30, [40, 160, 40])},
    icon: {name: 'icon.png', mimeType: 'image/png', buffer: png(32, 32, [0, 120, 0])},
    icon2: {name: 'icon2.png', mimeType: 'image/png', buffer: png(32, 32, [200, 90, 0])},
    iconBmp: {name: 'icon.bmp', mimeType: 'image/bmp', buffer: bmp(32, 32, [0, 120, 0])},
    // A picture padded to 3 MiB, over the servers' 2 MiB upload limit (S2).
    big: {name: 'big.png', mimeType: 'image/png', buffer: Buffer.concat([png(40, 30, [40, 40, 160]), Buffer.alloc(3 * 1024 * 1024)]).subarray(0, 3 * 1024 * 1024)},
    // One rule colouring every heading red (S11).
    cssPlain: {name: 'red-headings.css', mimeType: 'text/css', buffer: Buffer.from('h1, h2, h3, h4, h5, h6 { color: red; }\n')},
    photo: {name: 'photo.jpg', mimeType: 'image/jpeg', buffer: JPEG},
    logo: {name: 'logo.png', mimeType: 'image/png', buffer: png(1600, 160, [200, 30, 30])},
    logo2: {name: 'logo2.png', mimeType: 'image/png', buffer: png(400, 60, [30, 30, 200])},
    thumb: {name: 'thumb.png', mimeType: 'image/png', buffer: png(120, 120, [120, 30, 160])},
    home: {name: 'home.png', mimeType: 'image/png', buffer: png(300, 100, [30, 120, 160])},
    logoBmp: {name: 'logo.bmp', mimeType: 'image/bmp', buffer: bmp(120, 40, [204, 0, 0])},
};

test.describe('appearance & theming', () => {
    test('S1: a new press home page, its summary, its additional content and a style sheet', {tag: '@smoke'}, async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {manager} = await seedPress(ompApi, tag, {context: {description: {en: `<p>${SUMMARY}</p>`}}});
        const page = await actorPage(asUser, manager);
        const website = new WebsiteSettings(page, tag, {thumbnailField: 'pressThumbnail'});
        const home = new PublicLook(visitor, tag);

        // The home page, nothing set: the header, the footer and an empty
        // page between them (Rules 11, 12); control for the summary: its
        // text nowhere, no skip link to it (Rule 7).
        await home.goto();
        await expect(home.header).toBeVisible();
        await expect(home.footer).toBeVisible();
        expect(await home.homeParts()).toEqual([]);
        await expect(home.about).toHaveCount(0);
        await expect(visitor.getByText(SUMMARY)).toHaveCount(0);
        await expect(home.skipLinks.first()).toBeAttached();
        expect((await home.skipLinkTargets()).filter((l) => l.targetInsideAbout)).toEqual([]);

        // The "Theme" tab as it opens: Settings › Website opens on
        // "Appearance" › "Theme" (Rule 1), "Default Theme" alone (Rule 4),
        // the press's fields in their order with their new-press values
        // (Fields, "Theme").
        await website.goto();
        await expect(website.topTab('appearance')).toHaveAttribute('aria-selected', 'true');
        await expect(website.sideTab('theme')).toHaveAttribute('aria-selected', 'true');
        const theme = website.theme;
        await theme.ready();
        expect(await theme.themeChoices()).toEqual(['Default Theme']);
        expect(await theme.fieldLabels()).toEqual(THEME_FIELDS);
        expect(await theme.chosen('typography')).toEqual(['Noto Sans: A digital-native font designed by Google for extensive language support.']);
        expect((await theme.colourBox.inputValue()).toUpperCase()).toBe('#1E6292');
        await expect(theme.box('Show the press summary on the homepage.')).not.toBeChecked();
        await expect(theme.box('Show the homepage image as the header background.')).not.toBeChecked();
        expect(await theme.chosen('displayStats')).toEqual(['Do not display submission usage statistics chart for reader.']);
        await expect(theme.box("Add list of links to all of the press's series on the catalog page")).not.toBeChecked();

        // The summary: "Saved"; the visitor's home page gains "About the
        // Press" with the text, and a skip link to it (Rule 7).
        await theme.box('Show the press summary on the homepage.').check();
        await theme.save();
        await home.reload();
        await expect(home.aboutHeading).toHaveText(ABOUT_PRESS);
        await expect(home.about).toContainText(SUMMARY);
        expect((await home.skipLinkTargets()).filter((l) => l.targetInsideAbout).length).toBe(1);

        // "Additional Content": at the foot of the home page, after "About
        // the Press"; not on the "About the Press" page (Rules 12, 19).
        const advanced = await website.open('advanced');
        await advanced.typeAdditionalContent('Welcome text');
        await advanced.save();
        await home.reload();
        await expect(home.additionalContent).toHaveText('Welcome text');
        const parts = await home.homeParts();
        expect(parts[parts.length - 1]).toBe('additional_content');
        expect(parts.indexOf('homepage_about')).toBeGreaterThanOrEqual(0);
        expect(parts.indexOf('homepage_about')).toBeLessThan(parts.indexOf('additional_content'));
        await home.openFromMenu('About', ABOUT_PRESS);
        await expect(home.heading).toHaveText(ABOUT_PRESS);
        await expect(home.additionalContent).toHaveCount(0);
        await expect(visitor.getByText('Welcome text')).toHaveCount(0);

        // The style sheet, a comment block and a `:root` rule first: chosen,
        // the box shows its name and "Remove"; saved, it still reads the
        // chosen name and "Remove" (Fields, the upload boxes: a ".css" file
        // is saved whatever it holds); the page reloaded, "styleSheet.css" as
        // a link to the stored file and "Remove" (Fields, "Advanced").
        await home.goto();
        const themeHeadingColour = await home.colourOf(home.aboutHeading);
        expect(themeHeadingColour).not.toBe(RED);
        const dashboardBefore = await dashboardLook(page, tag);
        let tab = await openTab(website, 'advanced');
        await tab.styleSheet.expectUploadOffered(true);
        expect(await tab.styleSheet.choose(FILES.css)).toBe(200);
        await expect(tab.styleSheet.field).toContainText('red-headings.css');
        await expect(tab.styleSheet.button('Remove')).toBeVisible({timeout: T});
        await tab.save();
        await expect(tab.styleSheet.field).toContainText('red-headings.css');
        await expect(tab.styleSheet.button('Remove')).toBeVisible({timeout: T});
        await expect(tab.styleSheet.field.getByRole('link', {name: 'styleSheet.css', exact: true})).toHaveCount(0);
        await website.reload();
        tab = await website.open('advanced');
        await expect(tab.styleSheet.field.getByRole('link', {name: 'styleSheet.css', exact: true})).toBeVisible({timeout: T});
        await expect(tab.styleSheet.button('Remove')).toBeVisible({timeout: T});
        await expect(tab.styleSheet.field).not.toContainText('red-headings.css');

        // The visitor's "About the Press" heading is red; no heading on the
        // Press Manager's Dashboard is (Rule 26).
        await home.reload();
        await expect(home.aboutHeading).toHaveCSS('color', RED);
        const dashboardStyled = await dashboardLook(page, tag);
        expect(dashboardStyled.headingColours.length).toBeGreaterThan(0);
        expect(dashboardStyled.headingColours).not.toContain(RED);
        expect(dashboardStyled.headingColours).toEqual(dashboardBefore.headingColours);
        expect(dashboardStyled.styleSheets.filter((s) => /styleSheet/.test(s))).toEqual([]);

        // Removed and saved: the heading is back in the theme's colour
        // (Rule 26; A5 not read).
        tab = await openTab(website, 'advanced');
        await tab.styleSheet.field.getByRole('button', {name: 'Remove', exact: true}).first().click();
        await tab.styleSheet.expectUploadOffered(true);
        await tab.save();
        await home.reload();
        await expect(home.aboutHeading).toHaveText(ABOUT_PRESS);
        await expect(home.aboutHeading).toHaveCSS('color', themeHeadingColour);

        // A file the box does not take: a picture dropped on the empty style
        // sheet box is refused in the box and nothing is sent (Fields, the
        // upload boxes); the accepted style sheet above sent its upload.
        tab = await openTab(website, 'advanced');
        await tab.styleSheet.expectUploadOffered(true);
        expect(await tab.styleSheet.dropRefused(FILES.picture)).toBe(0);
        await expect(tab.styleSheet.refusal).toHaveText(WRONG_TYPE);
    });

    test('S2: the fonts, the header colour and the favicon, from the press and from the Settings Wizard', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const {manager, name} = await seedPress(ompApi, tag);
        const page = await actorPage(asUser, manager);
        const website = new WebsiteSettings(page, tag, {thumbnailField: 'pressThumbnail'});
        const home = new PublicLook(visitor, tag);

        // Control, first read: the Dashboard's own header colour and fonts.
        const dashboardBefore = await dashboardLook(page, tag);

        // Kept across side tabs (Rule 2).
        let theme = await openTab(website, 'theme');
        await theme.choice(LORA_OPEN_SANS).check();
        await website.open('appearance-setup');
        theme = await website.open('theme');
        await expect(theme.choice(LORA_OPEN_SANS)).toBeChecked();

        // "Typography": headings in Lora, text in Open Sans (Rule 5). An
        // empty press home page has no heading in its body: the headings
        // read are the header's press name (the theme's heading font) and,
        // on "About the Press", the page's heading.
        await home.goto();
        const before = await home.headerLook();
        const fontsBefore = await home.fonts();
        expect(fontsBefore.siteName).toMatch(/Noto Sans/);
        expect(fontsBefore.text).toMatch(/Noto Sans/);
        await theme.save();
        await home.reload();
        const fontsHome = await home.fonts();
        expect(fontsHome.siteName).toMatch(/^"?Lora"?,/);
        expect(fontsHome.text).toMatch(/^"?Open Sans"?,/);
        await home.openFromMenu('About', ABOUT_PRESS);
        await expect(home.heading).toHaveText(ABOUT_PRESS);
        const fontsAbout = await home.fonts();
        expect(fontsAbout.heading).toMatch(/^"?Lora"?,/);
        expect(fontsAbout.text).toMatch(/^"?Open Sans"?,/);
        await home.goto();

        // "Colour", light: a yellow header with dark text, on the home page
        // and on "About the Press" (Rule 6); control on the same read: the
        // default colour's header text is light.
        expect(luminance(before.nameColour)).toBeGreaterThan(0.8);
        await theme.typeColour('#FFFF00');
        await theme.save();
        for (const open of [() => home.reload(), () => home.openFromMenu('About', ABOUT_PRESS)]) {
            await open();
            const look = await home.headerLook();
            expect(look.background).toBe('rgb(255, 255, 0)');
            expect(luminance(look.nameColour)).toBeLessThan(0.2);
        }

        // "Colour", dark: navy blue (Rule 6).
        await theme.typeColour('#000080');
        await theme.save();
        await home.goto();
        expect((await home.headerLook()).background).toBe(NAVY);

        // A three-digit code over "#000080": "Saved", and the header stays
        // navy (Rule 6; the box keeps the typed code and sends the previous
        // colour, screen notes ccI08E).
        await theme.typeColour('#fff');
        await expect(theme.colourBox).toHaveValue('#fff');
        await theme.save();
        await home.reload();
        expect((await home.headerLook()).background).toBe(NAVY);

        // A code the box cannot read: "Saved", and the header stays navy (Rule 6).
        await theme.typeColour('red');
        await expect(theme.colourBox).toHaveValue('red');
        await theme.save();
        await home.reload();
        expect((await home.headerLook()).background).toBe(NAVY);

        // A code without "#": taken, a red header (Rule 6).
        await theme.typeColour('FF0000');
        await theme.save();
        await home.reload();
        expect((await home.headerLook()).background).toBe(RED);

        // An emptied box: "Saved"; on the page loaded again the box reads
        // the colour saved before (Rule 6).
        await theme.typeColour('');
        await expect(theme.colourBox).toHaveValue('');
        await theme.save();
        await website.reload();
        theme = await website.open('theme');
        await expect(theme.colourBox).toHaveValue(/^#FF0000$/i);

        // A file the favicon box does not take: refused in the box, nothing
        // sent; reloaded, "Favicon" is empty (Fields, "Advanced"; Rule 2).
        // A BMP gets the same refusal (Fields, "A picture the server
        // refuses"). The accepted "icon.png" below sends its upload.
        const favicon = website.advanced.favicon();
        const expectFaviconEmpty = async () => {
            await openTab(website, 'advanced');
            await favicon.expectUploadOffered(true);
            await expect(favicon.thumbnail).toHaveCount(0);
            await expect(favicon.refusal).toHaveCount(0);
        };
        await website.open('advanced');
        await favicon.expectUploadOffered(true);
        expect(await favicon.dropRefused(FILES.photo)).toBe(0);
        await expectFaviconEmpty();
        expect(await favicon.dropRefused(FILES.iconBmp)).toBe(0);

        // A picture too large: refused in the box with both sizes, nothing
        // sent; reloaded, "Favicon" is empty (Fields, "A file refused in the
        // box").
        await expectFaviconEmpty();
        expect(await favicon.dropRefused(FILES.big, TOO_BIG)).toBe(0);
        await expectFaviconEmpty();
        await expect(favicon.refusalReading(TOO_BIG)).toHaveCount(0);

        // "Favicon": chosen and saved, the icon of the visitor's tab and of
        // the Press Manager's Dashboard (Rule 27); control: none before.
        await home.reload();
        expect((await home.faviconHrefs()).filter((h) => /favicon/.test(h))).toEqual([]);
        expect(await favicon.choose(FILES.icon)).toBe(200);
        await expect(favicon.thumbnail).toBeVisible();
        await website.advanced.save();
        await home.reload();
        const ICON = /\/public\/presses\/\d+\/favicon_en\.png/;
        const iconAddress = (await home.faviconHrefs()).find((h) => ICON.test(h)) || '';
        expect(iconAddress).toMatch(ICON);
        const icon = await visitor.goto(iconAddress);
        expect(Buffer.compare(await icon.body(), FILES.icon.buffer), 'the icon is icon.png').toBe(0);
        expect((await dashboardLook(page, tag)).favicons).toContain(iconAddress);

        // "Favicon" replaced by another PNG in one save: the address noted
        // before shows "icon2.png" (Side effects).
        await openTab(website, 'advanced');
        await favicon.removeButton.click();
        await favicon.expectUploadOffered(true);
        expect(await favicon.choose(FILES.icon2)).toBe(200);
        await website.advanced.save();
        const swapped = await visitor.goto(iconAddress);
        expect(swapped && swapped.status()).toBe(200);
        expect(Buffer.compare(await swapped.body(), FILES.icon2.buffer), 'the old address serves icon2.png').toBe(0);

        // The Site Administrator's wizard: the row's arrow offers "Edit",
        // "Remove" and "Settings wizard"; the wizard's tabs (Rule 34).
        const admin = await actorPage(asUser, 'admin');
        const wizard = new SettingsWizard(admin);
        await wizard.gotoHostedContexts();
        expect(await wizard.openRowActions(name)).toEqual(['Edit', 'Remove', 'Settings wizard']);
        await wizard.chooseWizard(name);
        await expect.poll(() => wizard.topTabNames()).toEqual(['Setup', 'Plugins', 'Users']);
        expect(await wizard.sideTabNames()).toEqual(['Press', 'Appearance', 'Languages', 'Search Indexing', 'Restrict Bulk Emails']);

        // Unsaved in the wizard: the fields of the press's "Theme" tab; a
        // colour kept while "Press" is open, gone after a reload with no
        // question (Rule 34).
        const dialogs = [];
        admin.on('dialog', (d) => {
            dialogs.push(d.type());
            d.accept().catch(() => {});
        });
        let appearance = await wizard.openAppearance();
        expect(await appearance.fieldLabels()).toEqual(THEME_FIELDS);
        await appearance.typeColour('#1B5E20');
        await wizard.openSideTab('Press');
        appearance = await wizard.openAppearance();
        await expect(appearance.colourBox).toHaveValue(/^#1B5E20$/i);
        await admin.reload();
        appearance = await wizard.openAppearance();
        await expect(appearance.colourBox).toHaveValue(/^#FF0000$/i);
        expect(dialogs).toEqual([]);

        // Saved in the wizard: the visitor's header is dark green; the Press
        // Manager's reloaded "Theme" tab reads "#1B5E20" (Rule 34).
        await appearance.typeColour('#1B5E20');
        await appearance.save();
        await home.goto();
        expect((await home.headerLook()).background).toBe('rgb(27, 94, 32)');
        theme = await openTab(website, 'theme');
        expect((await theme.colourBox.inputValue()).toUpperCase()).toBe('#1B5E20');

        // Control: through every save the Dashboard kept its own header
        // colour and fonts (Rule 4).
        const dashboardAfter = await dashboardLook(page, tag);
        expect(dashboardAfter.headerBackground).toBe(dashboardBefore.headerBackground);
        expect(dashboardAfter.font).toBe(dashboardBefore.font);
        expect(dashboardAfter.font).not.toMatch(/Open Sans|Lora/);
    });

    test('S3: the logo, the thumbnail, the homepage image and the page footer', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const {manager, name} = await seedPress(ompApi, tag);
        const page = await actorPage(asUser, manager);
        const website = new WebsiteSettings(page, tag, {thumbnailField: 'pressThumbnail'});
        const home = new PublicLook(visitor, tag);
        const site = new PublicLook(visitor, 'index');

        // "Logo" uploaded: a preview with "Remove", no "Restore Original",
        // and "Alternate text" under its guidance (Fields, the upload boxes).
        let setup = await openTab(website, 'appearance-setup');
        let logo = setup.logo();
        expect(await logo.choose(FILES.logo)).toBe(200);
        await expect(logo.thumbnail).toBeVisible();
        await expect(logo.removeButton).toBeVisible();
        await expect(logo.restoreButton).toHaveCount(0);
        await expect(logo.altText).toBeVisible();
        await expect(logo.altText).toHaveValue('');
        await expect(logo.altTextGuidance).toHaveText(ALT_GUIDANCE);

        // Control: before the first "Save", the upload has not reached the
        // visitor's header (Fields, the upload boxes).
        await home.goto();
        await expect(home.textNameLink).toHaveText(name);
        await expect(home.logo).toHaveCount(0);

        // "Logo" saved: in the header in place of the press's name, 800 ×
        // 80, "Journal logo" as its description, a link to the home page;
        // on "About the Press" too (Rule 20).
        await logo.altText.fill('Journal logo');
        await setup.save();
        await home.reload();
        const shown = await home.logoShown();
        expect([shown.width, shown.height, shown.alt]).toEqual([800, 80, 'Journal logo']);
        await expect(home.textNameLink).toHaveCount(0);
        const logoAddress = shown.src;
        await home.openFromMenu('About', ABOUT_PRESS);
        await expect(home.heading).toHaveText(ABOUT_PRESS);
        await expect(home.logo).toHaveAttribute('alt', 'Journal logo');
        await home.logoLink.click();
        await expect(home.root).toBeAttached({timeout: T});
        expect(new URL(visitor.url()).pathname).toMatch(new RegExp(`^/index\\.php/${tag}(/index)?$`));

        // Replaced, then restored: reloaded, the saved preview and "Journal
        // logo" with no "Upload File"; "Remove" brings "Restore Original"
        // and "Upload File"; "logo2.png" arrives with an empty "Alternate
        // text" and "Restore Original" still shows; restored, the saved
        // logo and its text (Fields, the upload boxes).
        await website.reload();
        setup = await website.open('appearance-setup');
        logo = setup.logo();
        await expect(logo.thumbnail).toBeVisible({timeout: T});
        await expect(logo.altText).toHaveValue('Journal logo');
        const savedPreview = await logo.thumbnail.getAttribute('src');
        expect(savedPreview).toBeTruthy();
        await logo.expectUploadOffered(false);
        await expect(logo.button('Remove')).toBeVisible({timeout: T});
        await expect(logo.button('Upload File')).toHaveCount(0);
        await logo.removeButton.click();
        await expect(logo.restoreButton).toBeVisible();
        await logo.expectUploadOffered(true);
        await expect(logo.thumbnail).toHaveCount(0);
        expect(await logo.choose(FILES.logo2)).toBe(200);
        await expect(logo.thumbnail).toBeVisible();
        await expect(logo.thumbnail).not.toHaveAttribute('src', savedPreview || '');
        await expect(logo.altText).toHaveValue('');
        await expect(logo.restoreButton).toBeVisible();
        await logo.restoreButton.click();
        await expect(logo.thumbnail).toHaveAttribute('src', savedPreview || '');
        await expect(logo.altText).toHaveValue('Journal logo');

        // Replaced from the keyboard: reloaded, Tab reaches the box's
        // "Upload File", announced to a screen reader though not shown on
        // the screen, and Enter opens the file chooser; "logo2.png" takes the place of "logo.png" with an empty
        // "Alternate text" and "Restore Original"; restored, the saved logo
        // and its text (Fields, the upload boxes).
        await website.reload();
        setup = await website.open('appearance-setup');
        logo = setup.logo();
        await expect(logo.altText).toHaveValue('Journal logo');
        await expect(logo.thumbnail).toHaveAttribute('src', savedPreview || '');
        await expect.poll(() => logo.uploadPresence(), {timeout: T}).toEqual({announced: true, onScreen: false});
        expect(await logo.chooseByKeyboard(FILES.logo2, {tab: true})).toBe(200);
        await expect(logo.altText).toHaveValue('');
        await expect(logo.restoreButton).toBeVisible();
        await expect(logo.thumbnail).not.toHaveAttribute('src', savedPreview || '');
        await logo.restoreButton.click();
        await expect(logo.thumbnail).toHaveAttribute('src', savedPreview || '');
        await expect(logo.altText).toHaveValue('Journal logo');

        // The thumbnail: beside the press in the site's list, "Thumb" as its
        // description (Rule 21).
        const thumb = setup.thumbnail();
        expect(await thumb.choose(FILES.thumb)).toBe(200);
        await thumb.altText.fill('Thumb');
        await setup.save();
        await site.goto();
        const thumbImg = site.siteThumbnail(name);
        await expect(thumbImg).toBeVisible({timeout: T});
        await expect(thumbImg).toHaveAttribute('alt', 'Thumb');
        await expect(thumbImg).toHaveAttribute('src', /pressThumbnail_en\.png/);
        await expect.poll(() => thumbImg.evaluate((i) => i.complete && i.naturalWidth)).toBe(120);

        // "Homepage Image": at the size it was uploaded, 300 × 100, on a
        // press (Rule 18; A1 not read). Control: none before.
        await home.goto();
        await expect(home.homepageImage).toHaveCount(0);
        const homeImage = setup.homepageImage();
        expect(await homeImage.choose(FILES.home)).toBe(200);
        await homeImage.altText.fill('Our building');
        await setup.save();
        await home.reload();
        const image = await home.homepageImageShown();
        expect([image.width, image.height, image.naturalWidth]).toEqual([300, 100, 300]);
        await expect(home.homepageImage).toHaveAttribute('src', /homepageImage_en\.png/);
        expect((await home.headerLook()).backgroundImage).toBe('none');

        // "Header Background Image": ticked, the picture fills the header's
        // background on the home page and on "About the Press", and leaves the
        // body (Rule 8); unticked, back in the body (Rule 18).
        let theme = await website.open('theme');
        await theme.box('Show the homepage image as the header background.').check();
        await theme.save();
        await home.reload();
        expect((await home.headerLook()).backgroundImage).toMatch(/homepageImage_en\.png/);
        await expect(home.root).toBeAttached();
        await expect(home.homepageImage).toHaveCount(0);
        await home.openFromMenu('About', ABOUT_PRESS);
        await expect(home.heading).toHaveText(ABOUT_PRESS);
        expect((await home.headerLook()).backgroundImage).toMatch(/homepageImage_en\.png/);
        theme = await openTab(website, 'theme');
        await theme.box('Show the homepage image as the header background.').uncheck();
        await theme.save();
        await home.goto();
        await expect(home.homepageImage).toBeVisible();
        expect((await home.headerLook()).backgroundImage).toBe('none');

        // "Page Footer": at the foot of the home page and of "About the
        // Press", above the application's logo (Rule 22).
        setup = await website.open('appearance-setup');
        await setup.typeFooter('Footer line');
        await setup.save();
        for (const open of [() => home.reload(), () => home.openFromMenu('About', ABOUT_PRESS)]) {
            await open();
            await expect(home.footerContent).toHaveText('Footer line');
            expect(await home.footerAboveBrand()).toBe(true);
        }

        // A BMP "Logo" refused: on the tab loaded again, "Remove" under the
        // saved logo, "logo.bmp" chosen and saved: "Saved" does not show, a
        // notice at the top right says so for a few seconds, and the form's
        // foot reads "Please correct one error." with "Jump to next error"
        // (what the box itself shows is A16's, not read; the positive
        // control for "Saved" is every save above); reloaded, the box shows "logo.png" again, and the visitor's header
        // still shows the logo (Fields, the upload boxes).
        await website.reload();
        setup = await website.open('appearance-setup');
        logo = setup.logo();
        await expect(logo.thumbnail).toHaveAttribute('src', savedPreview || '', {timeout: T});
        await logo.removeButton.click();
        await logo.expectUploadOffered(true);
        expect(await logo.choose(FILES.logoBmp)).toBe(200);
        const refusedSave = await setup.pressSave();
        expect(refusedSave.status(), 'the save with a BMP logo is refused').toBe(400);
        await expect(setup.notSavedNotice).toBeVisible();
        await expect(setup.errorSummary).toContainText('Please correct one error.');
        await expect(setup.jumpToErrorButton).toBeVisible();
        await expect(setup.savedStatus).toHaveCount(0);
        await expect(setup.notSavedNotice).toHaveCount(0, {timeout: T});
        await website.reload();
        setup = await website.open('appearance-setup');
        logo = setup.logo();
        await expect(logo.thumbnail).toHaveAttribute('src', savedPreview || '', {timeout: T});
        await expect(logo.altText).toHaveValue('Journal logo');
        await home.goto();
        expect((await home.logoShown()).src).toBe(logoAddress);
        await expect(home.textNameLink).toHaveCount(0);

        // "Logo" replaced by another PNG in one save: "Remove", "logo2.png"
        // with "Journal logo", "Save": the logo's address noted before now
        // opens "logo2.png" (Side effects).
        await logo.removeButton.click();
        await logo.expectUploadOffered(true);
        expect(await logo.choose(FILES.logo2)).toBe(200);
        await logo.altText.fill('Journal logo');
        await setup.save();
        const swapped = await visitor.goto(logoAddress);
        expect(swapped && swapped.status()).toBe(200);
        expect(Buffer.compare(await swapped.body(), FILES.logo2.buffer), 'the old address serves logo2.png').toBe(0);

        // "Logo" removed: "Restore Original" shows; saved, the press's name
        // is back, and the logo's address no longer opens the picture
        // (Rule 20; Side effects). Control: the address opened "logo2.png"
        // just before.
        setup = await openTab(website, 'appearance-setup');
        logo = setup.logo();
        await logo.removeButton.click();
        await expect(logo.field.getByRole('button', {name: 'Restore Original', exact: true}).first()).toBeVisible();
        await setup.save();
        await home.goto();
        await expect(home.textNameLink).toHaveText(name);
        await expect(home.logo).toHaveCount(0);
        const gone = await visitor.goto(logoAddress);
        expect(gone && gone.status()).toBe(404);

        // The thumbnail removed: the press stays in the site's list, with no
        // picture beside it (Rule 21; A20 not read). Control: "thumb.png"
        // still stands there before the save.
        await site.goto();
        await expect(site.siteThumbnail(name)).toBeVisible({timeout: T});
        await setup.thumbnail().removeButton.click();
        await setup.save();
        await site.reload();
        await expect(site.siteEntry(name)).toBeVisible({timeout: T});
        await expect(site.siteThumbnail(name)).toHaveCount(0);
    });

    test('S4: the sidebar: blocks placed, ordered, switched off and removed', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const {manager} = await seedPress(ompApi, tag);
        const page = await actorPage(asUser, manager);
        const website = new WebsiteSettings(page, tag, {thumbnailField: 'pressThumbnail'});
        const plugins = new PluginsTab(page, tag);
        const home = new PublicLook(visitor, tag);
        const BLOCK = {'Web Feed Plugin': 'block_web_feed', '"Developed By" Block': 'block_developed_by'};

        // Control: before the first "Save", no sidebar (Rules 23, 24).
        await home.goto();
        await expect(home.main).toBeVisible();
        await expect(home.sidebar).toHaveCount(0);
        const widthAlone = (await home.layout()).main.width;

        // The list as it opens: one box per block, none ticked, the press's
        // four; no ""Make a Submission" Block" (Rule 23).
        let setup = await openTab(website, 'appearance-setup');
        let rows = await setup.sidebar.read();
        expect(rows.map((r) => r.label).sort()).toEqual(PRESS_BLOCKS);
        expect(rows.filter((r) => r.checked)).toEqual([]);
        expect(rows.map((r) => r.label).filter((l) => /Make a Submission/.test(l))).toEqual([]);

        // A block plugin enabled: ""Developed By" Block" is not in the list
        // of the page still open, and joins it, unticked, once the page is
        // loaded again (Rule 23).
        await plugins.goto();
        await expect(plugins.enabledBox('developedbyblockplugin')).not.toBeChecked();
        expect(await plugins.enable('developedbyblockplugin')).toBe(200);
        setup = await website.open('appearance-setup');
        await expect(setup.sidebar.rows()).toHaveCount(4);
        expect((await setup.sidebar.labels()).sort()).toEqual(PRESS_BLOCKS);
        setup = await openTab(website, 'appearance-setup');
        rows = await setup.sidebar.read();
        expect(rows.length).toBe(5);
        expect(rows.find((r) => r.label === '"Developed By" Block')).toEqual({label: '"Developed By" Block', checked: false});

        // Placed: the three ticked boxes first, the unticked after; the
        // visitor's sidebar holds the feed and "Developed By" blocks in the
        // list's order, nothing for the one-language toggle (Rules 23, 24).
        const PLACED = ['Web Feed Plugin', '"Developed By" Block', 'Language Toggle Block'];
        for (const label of PLACED) await setup.sidebar.box(label).check();
        await setup.save();
        setup = await openTab(website, 'appearance-setup');
        rows = await setup.sidebar.read();
        expect(rows.slice(0, 3).map((r) => r.label).sort()).toEqual([...PLACED].sort());
        expect(rows.map((r) => r.checked)).toEqual([true, true, true, false, false]);
        const shownOrder = rows.slice(0, 3).map((r) => r.label).filter((l) => BLOCK[l]).map((l) => BLOCK[l]);
        await home.reload();
        await expect(home.sidebar).toBeVisible();
        await expect.poll(() => home.sidebarBlocks()).toEqual(shownOrder);
        await expect(home.sidebar.locator('.block_language')).toHaveCount(0);

        // Dragged: ""Developed By" Block" by its handle to the top (Rules 23, 24).
        await setup.sidebar.dragToTop('"Developed By" Block');
        await expect.poll(() => setup.sidebar.labels().then((l) => l[0])).toBe('"Developed By" Block');
        await setup.save();
        await home.reload();
        await expect.poll(() => home.sidebarBlocks().then((b) => b[0])).toBe('block_developed_by');

        // Moved by its arrow ("Increase position of Web Feed Plugin") until
        // the row stands first (Rules 23, 24; A3 not read).
        await expect(setup.sidebar.upArrow('Web Feed Plugin')).toHaveText(exactly('Increase position of Web Feed Plugin'));
        expect(await setup.sidebar.moveToTop('Web Feed Plugin')).toBeGreaterThan(0);
        expect((await setup.sidebar.read())[0]).toEqual({label: 'Web Feed Plugin', checked: true});
        await setup.save();
        await home.reload();
        await expect.poll(() => home.sidebarBlocks()).toEqual(['block_web_feed', 'block_developed_by']);

        // Its plugin switched off: the block leaves the visitor's sidebar;
        // the page still open lists it, the page loaded again does not
        // (Rule 25); the tab is left unsaved (A4).
        await plugins.goto();
        expect(await disablePlugin(page, plugins, 'webfeedplugin')).toBe(200);
        await home.reload();
        await expect.poll(() => home.sidebarBlocks()).toEqual(['block_developed_by']);
        setup = await website.open('appearance-setup');
        await expect(setup.sidebar.row('Web Feed Plugin')).toBeVisible();
        setup = await openTab(website, 'appearance-setup');
        rows = await setup.sidebar.read();
        expect(rows.length).toBe(4);
        expect(rows.map((r) => r.label)).not.toContain('Web Feed Plugin');

        // Its plugin switched on again: ticked and first again, in the list
        // and in the visitor's sidebar (Rule 25).
        await plugins.goto();
        expect(await plugins.enable('webfeedplugin')).toBe(200);
        setup = await openTab(website, 'appearance-setup');
        expect((await setup.sidebar.read())[0]).toEqual({label: 'Web Feed Plugin', checked: true});
        await home.reload();
        await expect.poll(() => home.sidebarBlocks()).toEqual(['block_web_feed', 'block_developed_by']);

        // None ticked: no sidebar on the home page or "About the Press"; the
        // content keeps its width and stands in the middle (Rule 24).
        const widthWithSidebar = (await home.layout()).main.width;
        for (const label of await setup.sidebar.labels()) await setup.sidebar.box(label).uncheck();
        await setup.save();
        for (const open of [() => home.reload(), () => home.openFromMenu('About', ABOUT_PRESS)]) {
            await open();
            await expect(home.main).toBeVisible();
            await expect(home.sidebar).toHaveCount(0);
            const {main} = await home.layout();
            const viewport = await visitor.evaluate(() => document.documentElement.clientWidth);
            expect(main.width).toBe(widthWithSidebar);
            expect(Math.abs(main.left - (viewport - main.right))).toBeLessThanOrEqual(2);
        }
        expect(widthAlone).toBe(widthWithSidebar);
    });

    test('S5: the order of the masthead roles', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s5', testInfo);
        const member = (key, role, given, family, past = false) => ({
            username: `${tag}${key}`,
            givenName: given,
            familyName: family,
            email: `${tag}${key}@mail.test`,
            roles: past ? ['reader'] : [role],
            ...(past ? {pastRoles: [{role}]} : {}),
        });
        const {manager} = await seedPress(ompApi, tag, {
            users: [
                member('ed', 'editor', 'Edna', 'Editor'),
                member('se', 'sectionEditor', 'Sami', 'Serieseditor'),
                member('eb', 'editorialBoardMember', 'Ebba', 'Boardmember'),
                member('ped', 'editor', 'Pia', 'Pasteditor', true),
                member('pse', 'sectionEditor', 'Paul', 'Pastseries', true),
                member('peb', 'editorialBoardMember', 'Petra', 'Pastboard', true),
            ],
        });
        const page = await actorPage(asUser, manager);
        const website = new WebsiteSettings(page, tag, {thumbnailField: 'pressThumbnail'});
        const roles = new RolesTab(page, tag);
        const pub = new PublicLook(visitor, tag);
        const about = new AboutPages(visitor, tag);
        const roleHeadings = about.listHeadings();

        // Control: before the tab's first "Save", the visitor's masthead lists
        // "Editorial Board Member" last (Rule 28).
        await pub.goto('/about/editorialMasthead');
        await expect(roleHeadings).toHaveText(['Press editor', 'Series editor', 'Editorial Board Member']);

        // The list as it opens: the three roles, each with a drag handle and
        // both arrows and no box, no Reviewer role; "Reviewers" and its note
        // (Fields, "Editorial Masthead"; Rule 28). Above it the enrollment
        // masthead box, ticked on a new press; the reviewers box unticked
        // (pkp-lib#13370).
        let masthead = await openTab(website, 'appearance-masthead');
        await expect(masthead.enrollmentBox).toBeChecked();
        await expect(masthead.description).toHaveText(MASTHEAD_INTRO);
        expect(await masthead.roles.read()).toEqual([
            {label: 'Press editor', checked: null},
            {label: 'Series editor', checked: null},
            {label: 'Editorial Board Member', checked: null},
        ]);
        await expect(masthead.roles.rows().locator('.orderer__dragDrop')).toHaveCount(3);
        await expect(masthead.roles.rows().locator('button.orderer__up')).toHaveCount(3);
        await expect(masthead.roles.rows().locator('button.orderer__down')).toHaveCount(3);
        await expect(masthead.reviewersField).toContainText('Reviewers');
        await expect(masthead.reviewersField).toContainText(REVIEWERS_NOTE);
        await expect(masthead.reviewersBox).toHaveCount(1);
        await expect(masthead.reviewersBox).not.toBeChecked();

        // A role ticked before the first save: "Production editor" at the
        // place of its permission level, above "Series editor" (Rule 28).
        await roles.setRoleBox('Production editor', CONSIDER, true);
        // "Press editor" and "Production editor" share a permission level, so
        // the two come in either order between themselves (the list orders by
        // level alone; fix list B, flake-s26).
        const expectFourRoles = async () => {
            masthead = await openTab(website, 'appearance-masthead');
            const order = await masthead.roles.labels();
            expect([...order.slice(0, 2)].sort()).toEqual(['Press editor', 'Production editor']);
            expect(order.slice(2)).toEqual(['Series editor', BOARD]);
        };
        await expectFourRoles();

        // "Internal Reviewer" ticked: neither it nor "External Reviewer" is
        // in the list (Rule 28); "Production editor", ticked the same way,
        // is the positive control.
        await roles.setRoleBox('Internal Reviewer', CONSIDER, true);
        await expectFourRoles();

        // Reordered: "Editorial Board Member" first, "Saved"; the visitor's
        // masthead and history head with it, the others in the list's order,
        // a role with no member ("Production editor") having no heading
        // (Rule 28; U07 Rule 14a; same-level roles compared as read, A14).
        expect(await masthead.roles.moveToTop(BOARD)).toBe(3);
        const reordered = await masthead.roles.labels();
        expect(reordered[0]).toBe(BOARD);
        await masthead.save();
        await pub.goto();
        await pub.openFromMenu('About', 'Editorial Masthead');
        await expect(pub.heading).toHaveText('Editorial Masthead');
        await expect(roleHeadings).toHaveText(reordered.filter((r) => r !== 'Production editor'));
        await about.expectHistoryLine();
        await about.historyLink().click();
        await expect(visitor).toHaveURL(/\/about\/editorialHistory$/);
        await expect(pub.heading).toHaveText(/^Editorial History/);
        await expect(roleHeadings.first()).toHaveText(BOARD);

        // A role ticked after the first save: "Layout Editor" last (Rule 28).
        await roles.setRoleBox('Layout Editor', CONSIDER, true);
        masthead = await openTab(website, 'appearance-masthead');
        const withLayout = [...reordered, 'Layout Editor'];
        expect(await masthead.roles.labels()).toEqual(withLayout);

        // A role unticked and ticked again on "Roles": back at its old place,
        // first. Unticked once more it is not in the list; the tab saved
        // without it and the role ticked again, it stands last; moved first
        // again and saved (Rule 28).
        await roles.setRoleBox(BOARD, CONSIDER, false);
        await roles.setRoleBox(BOARD, CONSIDER, true);
        masthead = await openTab(website, 'appearance-masthead');
        expect(await masthead.roles.labels()).toEqual(withLayout);
        await roles.setRoleBox(BOARD, CONSIDER, false);
        masthead = await openTab(website, 'appearance-masthead');
        const withoutBoard = withLayout.filter((r) => r !== BOARD);
        expect(await masthead.roles.labels()).toEqual(withoutBoard);
        await masthead.save();
        await roles.setRoleBox(BOARD, CONSIDER, true);
        masthead = await openTab(website, 'appearance-masthead');
        expect(await masthead.roles.labels()).toEqual([...withoutBoard, BOARD]);
        expect(await masthead.roles.moveToTop(BOARD)).toBe(withoutBoard.length);
        expect(await masthead.roles.labels()).toEqual(withLayout);
        await masthead.save();

        // "Present a masthead based on user enrollments" unticked: "Editorial
        // Board Member" one down, to second; unticked, the list and
        // "Reviewers" leave the tab (removed, not hidden) before any save;
        // saved and reloaded, the box still unticked and the list not on the
        // tab (Fields, "Editorial Masthead"; Rule 28a; Settings bullet 15a).
        await masthead.roles.downArrow(BOARD).click();
        await expect.poll(() => masthead.roles.labels().then((l) => l.indexOf(BOARD)), {timeout: T}).toBe(1);
        const movedOrder = await masthead.roles.labels();
        const saves = countSaves(page);
        await masthead.enrollmentBox.uncheck();
        await expect(masthead.enrollmentBox).not.toBeChecked();
        await expect(masthead.enrollmentField).toBeVisible();
        await expect(masthead.rolesField).toHaveCount(0);
        await expect(masthead.reviewersField).toHaveCount(0);
        expect(saves).toHaveLength(0);
        await masthead.save();
        expect(saves).toHaveLength(1);
        masthead = await openTab(website, 'appearance-masthead');
        await expect(masthead.enrollmentField).toBeVisible();
        await expect(masthead.enrollmentBox).not.toBeChecked();
        await expect(masthead.rolesField).toHaveCount(0);
        await expect(masthead.reviewersField).toHaveCount(0);

        // Ticked again: the list is back in the order saved with the box
        // unticked, "Editorial Board Member" second; saved, the visitor's
        // reloaded masthead headings follow the list's order, the roles with
        // no member left out (Rule 28a).
        await masthead.enrollmentBox.check();
        await expect(masthead.rolesField).toBeVisible();
        await expect(masthead.reviewersField).toBeVisible();
        await expect.poll(() => masthead.roles.labels(), {timeout: T}).toEqual(movedOrder);
        expect(movedOrder[1]).toBe(BOARD);
        await masthead.save();
        await pub.goto('/about/editorialMasthead');
        await expect(pub.heading).toHaveText('Editorial Masthead');
        await expect(roleHeadings).toHaveText(movedOrder.filter((r) => r !== 'Production editor' && r !== 'Layout Editor'));

        // "Enable listing of reviewers on the masthead": ticked and saved,
        // still ticked after a reload (Fields, "Editorial Masthead"; Settings
        // bullet 15b).
        await expect(masthead.reviewersBox).not.toBeChecked();
        await masthead.reviewersBox.check();
        await masthead.save();
        masthead = await openTab(website, 'appearance-masthead');
        await expect(masthead.reviewersBox).toBeChecked();
        await expect(masthead.enrollmentBox).toBeChecked();
    });

    test('S6: the "Lists" tab: refused numbers, then one entry a page', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s6', testInfo);
        const {manager} = await seedPress(ompApi, tag, {categories: [{path: 'arts', title: 'Arts'}]});
        const titles = [1, 2, 3].map((n) => `Book ${n} ${tag}`);
        for (const [i, title] of titles.entries()) {
            await ompApi.createSubmission({
                tag: `${tag}b${i + 1}`,
                context: tag,
                submitter: manager,
                title,
                published: true,
                datePublished: `2024-03-0${i + 1}`,
                categories: ['arts'],
            });
        }
        const home = new PublicLook(visitor, tag);
        const page = await actorPage(asUser, manager);
        const website = new WebsiteSettings(page, tag, {thumbnailField: 'pressThumbnail'});

        // As it opens: 25 and 10 (Fields, "Lists").
        let lists = await openTab(website, 'lists');
        await expect(lists.itemsPerPage).toHaveValue('25');
        await expect(lists.pageLinks).toHaveValue('10');

        // Refused: emptied, nothing is sent; 0, -1, text and a decimal come
        // back refused from the server (the positive control for "nothing is
        // sent"); then "Page links" at 0 (Fields, "Lists").
        await lists.itemsPerPage.fill('');
        expect(await lists.saveRefused('lists-itemsPerPage-control', 'This field is required.')).toBe(0);
        for (const [value, message] of [
            ['0', 'This must be at least 1.'],
            ['-1', 'This must be at least 1.'],
            ['abc', 'This is not a valid integer.'],
            ['2.5', 'This is not a valid integer.'],
        ]) {
            await lists.itemsPerPage.fill(value);
            expect(await lists.saveRefused('lists-itemsPerPage-control', message)).toBe(1);
        }
        await lists.itemsPerPage.fill('25');
        await lists.pageLinks.fill('0');
        expect(await lists.saveRefused('lists-numPageLinks-control', 'This must be at least 1.')).toBe(1);

        // No upper limit (Fields, "Lists").
        await lists.itemsPerPage.fill('100000');
        await lists.pageLinks.fill('100000');
        await lists.save();

        // One a page: saved; reloaded, 1 and 3 (Rule 2).
        await lists.itemsPerPage.fill('1');
        await lists.pageLinks.fill('3');
        await lists.save();
        lists = await openTab(website, 'lists');
        await expect(lists.itemsPerPage).toHaveValue('1');
        await expect(lists.pageLinks).toHaveValue('3');

        // A category's page, one book a page: "Next" alone, then both links,
        // then "Previous" alone, each book met once (Rules 29, 30; U08 Rule
        // 24).
        await home.goto('/catalog/category/arts');
        await expect(home.heading).toHaveText('Arts');
        const seen = [];
        for (const [previous, next] of [[0, 1], [1, 1], [1, 0]]) {
            if (seen.length) await home.turnPage('next');
            const listed = await home.listedTitles();
            expect(listed).toHaveLength(1);
            seen.push(...listed);
            await expect(home.pagination).toBeVisible();
            await expect(home.previousLink).toHaveCount(previous);
            await expect(home.nextLink).toHaveCount(next);
            if (previous) await expect(home.previousLink).toHaveText('Previous');
            if (next) await expect(home.nextLink).toHaveText('Next');
        }
        expect([...seen].sort()).toEqual(titles);

        // "Page links" at 3: "Roles" shows one role and "1 2 3"; on page 3
        // the numbers read "2 3 4", the current page's in the middle
        // (Rules 29, 30).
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
        // before the current page's and none after it (Rule 30); the list's
        // own ">" shows there is a page 3.
        lists = await openTab(website, 'lists');
        await lists.pageLinks.fill('2');
        await lists.save();
        await roles.goto({row: null});
        await expect(roles.pageNumbers).toHaveText(['1', '2']);
        await expect(roles.currentPageNumber).toHaveText('1');
        await roles.pressPageNumber(2);
        await expect(roles.pageNumbers).toHaveText(['1', '2']);
        await expect(roles.currentPageNumber).toHaveText('2');
        await expect(roles.grid.locator('.gridPages').getByRole('link', {name: '>', exact: true})).toBeVisible();

        // Control: Settings › Users & Roles › "Users" still lists every user
        // of the press (the Press Manager and admin) on one page (Rule 29).
        await page.goto(`/index.php/${tag}/management/settings/access`);
        const users = page.locator('table').filter({hasText: 'Mona Manager'}).first();
        await expect(users).toBeVisible({timeout: T});
        await expect(users.locator('tbody tr').filter({hasText: 'Mona Manager'})).toHaveCount(1);
        await expect(users.locator('tbody tr').filter({hasText: /\badmin\b/})).toHaveCount(1);
        await expect(users.locator('tbody tr')).toHaveCount(2);
    });

    test('S7: date formats, from the tab to the public pages', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s7', testInfo);
        const {manager} = await seedPress(ompApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA']},
            enableAnnouncements: true,
            numAnnouncementsHomepage: 1,
            announcements: [{title: 'Call for papers'}],
            users: [{username: `${tag}rv`, givenName: 'Rita', familyName: 'Reviewer', email: `${tag}rv@mail.test`, roles: ['externalReviewer']}],
        });
        const reviewed = await ompApi.createSubmission({
            tag: `${tag}r1`,
            context: tag,
            submitter: manager,
            title: `Reviewed book ${tag}`,
            submitted: true,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: `${tag}rv`, status: 'completed'}]}],
        });
        const book = await ompApi.createSubmission({
            tag: `${tag}b1`,
            context: tag,
            submitter: manager,
            title: `Dated book ${tag}`,
            published: true,
            chapters: [{title: 'Tides', page: true}],
        });
        const chapterId = book.chapters[0].id;
        const day = today();
        const page = await actorPage(asUser, manager);
        await page.clock.setFixedTime(new Date(day.date.getFullYear(), day.date.getMonth(), day.date.getDate(), 15, 5, 0));
        const website = new WebsiteSettings(page, tag, {thumbnailField: 'pressThumbnail'});
        const pub = new PublicLook(visitor, tag);
        const english = new PublicLook(visitor, tag, {locale: 'en'});
        const french = new PublicLook(visitor, tag, {locale: 'fr_CA'});
        const lang = visitor.locator('html');
        const bookPublished = visitor.locator('.item.date_published .sub_item').first().locator('.value');
        const catalogDate = visitor.locator('.obj_monograph_summary .date');

        // Control: before the first "Save", the announcement's date reads
        // the short default (Fields, "Date & Time"; Rule 31).
        await pub.goto();
        await expect(visitor.locator('section.cmp_announcements')).toContainText('Call for papers');
        await expect(pub.announcementDate).toHaveText(day.short);

        // The tab as it opens: five groups; each choice but "Custom" is
        // today's date or time in its pattern; the new-press choices marked
        // (Fields, "Date & Time").
        const dates = await openTab(website, 'dateTime');
        await expect(dates.form).toContainText('Date and Time Formats');
        expect(await dates.fieldLabels()).toEqual(['Date', 'Date (Short)', 'Time', 'Date & Time', 'Date & Time (Short)']);
        const labels = async (field) => (await dates.choices(field)).map((c) => c.label);
        expect(await labels('dateFormatLong')).toEqual([day.long, day.longNoComma, day.longDayFirst, day.longYearFirst, 'Custom']);
        expect(await labels('dateFormatShort')).toEqual([day.short, day.shortDashes, day.shortUs, day.shortDots, 'Custom']);
        expect(await labels('timeFormat')).toEqual(['15:05', '03:05 PM', '3:05PM', 'Custom']);
        expect(await dates.chosen('dateFormatLong')).toBe(day.long);
        expect(await dates.chosen('dateFormatShort')).toBe(day.short);
        expect(await dates.chosen('timeFormat')).toBe('03:05 PM');
        expect(await dates.chosen('datetimeFormatLong')).toBe(`${day.long} - 03:05 PM`);
        expect(await dates.chosen('datetimeFormatShort')).toBe(`${day.short} 03:05 PM`);

        // The combined choices follow (Rule 32).
        await dates.choice('dateFormatShort', day.shortDots).check();
        await expect.poll(() => dates.chosen('datetimeFormatShort')).toBe(`${day.shortDots} 03:05 PM`);
        await dates.choice('dateFormatShort', day.short).check();
        await expect.poll(() => dates.chosen('datetimeFormatShort')).toBe(`${day.short} 03:05 PM`);
        await dates.choice('dateFormatShort', day.shortDots).check();
        await dates.choice('dateFormatLong', day.longDayFirst).check();
        await expect.poll(() => dates.chosen('datetimeFormatLong')).toBe(`${day.longDayFirst} - 03:05 PM`);
        await dates.save();

        // The visitor's dates: the announcement in "Date (Short)"; the book's
        // "Published" date and its catalog date in "Date" (Rule 31).
        await pub.reload();
        await expect(pub.announcementDate).toHaveText(day.shortDots);
        await pub.goto(`/catalog/book/${book.submissionId}`);
        await expect(bookPublished).toHaveText(day.longDayFirst);
        await pub.goto('/catalog');
        await expect(catalogDate).toHaveText(day.longDayFirst);

        // A chapter's page, opened from the book's table of contents: its
        // "Published" date in "Date" (Rule 31; U69).
        await pub.goto(`/catalog/book/${book.submissionId}`);
        await visitor.locator('.item.chapters').getByRole('link', {name: 'Tides', exact: true}).click();
        await expect(visitor).toHaveURL(new RegExp(`/catalog/book/${book.submissionId}/chapter/${chapterId}$`));
        await expect(visitor.locator('.obj_chapter')).toBeVisible({timeout: T});
        await expect(pub.heading).toHaveText('Tides');
        await expect(bookPublished).toHaveText(day.longDayFirst);

        // Statistics by day: "Daily" on Statistics › "Monographs" writes each
        // day in the saved "Date" pattern, yesterday's last (Rule 31). The
        // days are read in the chart's table for screen readers.
        const desk = await actorPage(asUser, manager);
        const statistics = new StatisticsPage(desk, tag);
        await statistics.goto();
        const days = await statistics.chooseDaily();
        expect(days[days.length - 1]).toBe(today(-1).longDayFirst);
        expect(days.filter((d) => !/^\d{1,2} [A-Z][a-z]+ \d{4}$/.test(d))).toEqual([]);

        // A completed review: "Completed: …" in the "Read Review" window and
        // every date of the row's "History" are in the saved "Date & Time
        // (Short)" (Rule 31).
        const MOMENT = `${day.shortDots.replace(/\./g, '\\.')} \\d{2}:\\d{2} [AP]M`;
        const workflow = new DecisionWorkflow(desk, tag);
        await workflow.gotoEditorial(reviewed.submissionId);
        const reviewerRow = workflow.reviewerRow('Rita Reviewer');
        const reading = await openReadReview(desk, reviewerRow);
        await expect(reading.getByText(/^\s*Completed:/).first()).toHaveText(new RegExp(`^\\s*Completed:\\s*${MOMENT}\\s*$`));
        await reading.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(reading).toBeHidden({timeout: T});
        const history = await reviewHistoryLines(desk, reviewerRow);
        expect(history.filter((line) => !new RegExp(`^${MOMENT} \\S`).test(line))).toEqual([]);
        expect(history.some((line) => /Completed$/.test(line))).toBe(true);

        // French for visitors alone: the tab has no "French" button and no
        // French choices beside the English ones; the French home page keeps
        // the installation's default "Date (Short)" though "24.09.2026" is
        // saved, the English one reading the saved pattern, and the French
        // book page gives the default "Date" with French month names (A13
        // read as the scenario writes it) (Rule 3b; Settings bullets 26, 27).
        await expect(dates.group('dateFormatShort', 'en')).toBeVisible();
        await expect(dates.languageButton('French')).toHaveCount(0);
        await expect(dates.form.locator('.pkpFormLocales button')).toHaveCount(0);
        await expect(dates.group('dateFormatShort', 'fr_CA')).toHaveCount(0);
        await french.goto();
        await expect(lang).toHaveAttribute('lang', /^fr/);
        await expect(french.announcementDate).toHaveText(day.short);
        await french.goto(`/catalog/book/${book.submissionId}`);
        await expect(lang).toHaveAttribute('lang', /^fr/);
        await expect(bookPublished).toHaveText(day.frLong);
        await english.goto();
        await expect(lang).toHaveAttribute('lang', /^en/);
        await expect(english.announcementDate).toHaveText(day.shortDots);

        // "Custom": "d/m/Y" under "Date (Short)" (Rule 33), read on the
        // English page (the French visit switched the visitor's language).
        await dates.custom('dateFormatShort').check();
        await dates.customBox('dateFormatShort').fill('d/m/Y');
        await dates.save();
        await english.goto();
        await expect(lang).toHaveAttribute('lang', /^en/);
        await expect(english.announcementDate).toHaveText(day.shortSlash);
    });

    test('S8: a press in two languages', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s8', testInfo);
        const {manager} = await seedPress(ompApi, tag, {
            context: {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            enableAnnouncements: true,
            numAnnouncementsHomepage: 1,
            announcements: [{title: 'Call for papers'}],
        });
        const book = await ompApi.createSubmission({tag: `${tag}b1`, context: tag, submitter: manager, title: `Dated book ${tag}`, published: true});
        const bookPublished = visitor.locator('.item.date_published .sub_item').first().locator('.value');
        const lang = visitor.locator('html');
        const day = today();
        const page = await actorPage(asUser, manager);
        const website = new WebsiteSettings(page, tag, {locale: 'en', thumbnailField: 'pressThumbnail'});
        const english = new PublicLook(visitor, tag, {locale: 'en'});
        const french = new PublicLook(visitor, tag, {locale: 'fr_CA'});

        // Control: before the first "Save", no footer text on the English page.
        await english.goto();
        await expect(english.root).toBeAttached();
        await expect(english.footer).toBeVisible();
        await expect(english.footerContent).toHaveCount(0);

        // A French footer alone: both pages read it (Rule 3).
        const setup = await openTab(website, 'appearance-setup');
        await setup.showLanguage('French');
        await setup.typeFooter('Pied de page', 'fr_CA');
        await setup.save();
        await english.goto();
        await expect(english.footerContent).toHaveText('Pied de page');
        await french.goto();
        await expect(french.footerContent).toHaveText('Pied de page');

        // Both languages: each page its own (Rule 3).
        await setup.typeFooter('English footer', 'en');
        await setup.save();
        await english.goto();
        await expect(english.footerContent).toHaveText('English footer');
        await french.goto();
        await expect(french.footerContent).toHaveText('Pied de page');

        // An English logo alone: the French header shows it with its
        // description (Rule 3).
        const logo = setup.logo('en');
        expect(await logo.choose(FILES.logo)).toBe(200);
        await logo.altText.fill('Journal logo');
        await expect(setup.logo('fr_CA').thumbnail).toHaveCount(0);
        await setup.save();
        await french.goto();
        const shown = await french.logoShown();
        expect(shown.alt).toBe('Journal logo');
        expect(shown.src).toMatch(/pageHeaderLogoImage_en\.png/);

        // A book's date per language: the French book page in the default
        // "Date" with French month names (A13 read as the scenario writes
        // it); the French "Date" "24 septembre 2026" saved, the French page
        // reads it and the English one still the default (Rule 3a).
        await french.goto(`/catalog/book/${book.submissionId}`);
        await expect(lang).toHaveAttribute('lang', /^fr/);
        await expect(bookPublished).toHaveText(day.frLong);
        let dates = await openTab(website, 'dateTime');
        await dates.showLanguage('French');
        await dates.choice('dateFormatLong', day.frLongDayFirst, 'fr_CA').check();
        await dates.save();
        await french.goto(`/catalog/book/${book.submissionId}`);
        await expect(lang).toHaveAttribute('lang', /^fr/);
        await expect(bookPublished).toHaveText(day.frLongDayFirst);
        await english.goto(`/catalog/book/${book.submissionId}`);
        await expect(lang).toHaveAttribute('lang', /^en/);
        await expect(bookPublished).toHaveText(day.long);

        // Dates per language: the French "Date (Short)" on the French page
        // alone (Rule 3a).
        await english.goto();
        await expect(english.announcementDate).toHaveText(day.short);
        dates = await openTab(website, 'dateTime');
        await dates.showLanguage('French');
        await expect(dates.choice('dateFormatShort', day.shortDots, 'fr_CA')).toBeVisible();
        await dates.choice('dateFormatShort', day.shortDots, 'fr_CA').check();
        await dates.save();
        await french.goto();
        await expect(french.announcementDate).toHaveText(day.shortDots);
        await english.goto();
        await expect(english.announcementDate).toHaveText(day.short);
    });

    test('S11: a book page: the downloads chart and a style sheet on its headings', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const {manager} = await seedPress(ompApi, tag);
        // Published three months ago; the PDF downloaded three times on the 15th of last month.
        const now = new Date();
        const monthStart = (back) => new Date(now.getFullYear(), now.getMonth() - back, 1);
        const dayOf = (date, day) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${day}`;
        const monthName = (date) => date.toLocaleString('en-US', {month: 'short'});
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}b1`,
            context: tag,
            submitter: manager,
            title: 'Tide tables',
            abstract: '<p>An abstract.</p>',
            published: true,
            datePublished: dayOf(monthStart(3), '01'),
            publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript'}],
            usage: [{date: dayOf(monthStart(1), '15'), fileViews: [3]}],
        });
        const page = await actorPage(asUser, manager);
        const website = new WebsiteSettings(page, tag, {thumbnailField: 'pressThumbnail'});
        const look = new PublicLook(visitor, tag);

        // Control: before the two saves, no "Downloads" section and no red
        // heading (Rules 9, 26).
        await look.goto(`/catalog/book/${submissionId}`);
        await expect(look.heading).toHaveText('Tide tables');
        await expect(look.downloadsChart).toHaveCount(0);
        const before = await look.headingLooks();
        expect(before.map((h) => h.text)).toEqual(expect.arrayContaining(['Tide tables', 'Synopsis', 'Published']));
        expect(before.map((h) => h.colour)).not.toContain(RED);
        const publishedColour = await look.headingColour('Published');

        // The chart chosen: a "Downloads" section with a bar chart (Rule 9).
        const theme = await openTab(website, 'theme');
        await theme.choice('Use bar type of the chart for usage statistics display.').check();
        await theme.save();
        await look.reload();
        await expect(look.downloadsHeading).toHaveText('Downloads');
        const chart = await look.chartRead();
        expect(chart.type).toBe('bar');

        // Its months: the last twelve, each without its year, the current one
        // last; no control beside the chart (Rule 9).
        const months = Array.from({length: 12}, (_, i) => monthName(monthStart(11 - i)));
        expect(chart.months).toEqual(months);
        await expect(look.downloadsControls).toHaveCount(0);

        // A bar: pointed at, last month's shows the month and "All
        // Downloads: 3" (Rule 9).
        const label = await look.pointAtMonth(10);
        expect([label.title, ...label.lines.map((l) => l.trim())]).toEqual([months[10], 'All Downloads: 3']);

        // The style sheet on the book's page: the title and "Synopsis" red,
        // "Published" still grey (Rule 26).
        const advanced = await website.open('advanced');
        expect(await advanced.styleSheet.choose(FILES.cssPlain)).toBe(200);
        await advanced.save();
        await look.reload();
        await expect(look.heading).toHaveCSS('color', RED);
        expect(await look.headingColour('Tide tables')).toBe(RED);
        expect(await look.headingColour('Synopsis')).toBe(RED);
        expect(await look.headingColour('Published')).toBe(publishedColour);
    });
});
