// Issue report docs/issues/U17-OMP10-series-damaged-cover-save-hangs.md (U17 OMP10; the category window's twin,
// U16). A PNG whose picture data is damaged, chosen as a series' or a category's "Cover Image": "Save" fails on the
// server after part of the save is stored. Takes the report's Steps on PKP's default test dataset (a dataset
// fleet), as `rvaca`:
//   PART=series   {OMP}  1-10: "Library & Information Studies" › Edit, Subtitle "Test first", damaged.png, Save;
//                 Cancel, reopen; cover.png, Save (control); Edit, Subtitle "Test second", damaged.png, Save;
//                 Cancel, reopen: the window's "Current Image" and the series' page (catalog/series/lis);
//                 11-12 (2026-11-03): "Delete" under the broken picture, "OK"; reopen; the series' page.
//                 (2026-12-30) step 4 also ticks "Applied Science" under "Categories" and "Assign Minoti Inoue as Series
//                 editor"; step 7 reads whether the ticks were kept.
//   PART=category {OJS, OMP, OPS}  11-15: "Add Category" "Test Category" with damaged.png, Save; the list after a
//                 reload; "Applied Science" (OPS 3.5: "History") › Edit, cover.png, Save (control); Edit, damaged.png,
//                 Save; reopen.
//   PART=add      {OMP}  (2026-12-30) "Add Series": "Test Series" with "Applied Science" and "Assign David Buskins as
//                 Series editor" ticked and damaged.png, Save; Cancel, the table; the same title and path with no
//                 picture, Save; Cancel, reload, the table; Edit; cover.png, Save; Edit. Then the opposites: a sound
//                 PNG (the control), and a second try with another path (PART=retry takes that one alone).
//   PART=webp     {OJS, OMP, OPS}  (2026-12-30) a sound WebP saved as "photo.png" or "photo.jpg". {OMP}: "Political Economy"
//                 with cover.png, then photo.jpg; "photo.webp" at the uploader; "Add Series" "Test WebP" with photo.png,
//                 and the same path again; all: "Add Category" "Test WebP" with photo.png and the same path again, and
//                 the category "Applied Science" (OPS 3.5: "History") with cover.png, then photo.png.
//   PART=category-retry  (3.5) "Add Category" with damaged.png, "Cancel", the same path again; the list.
//   PART=add-refused {OMP}  (2026-12-30, with the fix in) "Add Series" with damaged.png refused, then cover.png and Save
//                 in the same window.
//   PART=truncated {OMP}  (2026-11-03) "Political Economy", "History", "Education": cover.png saved, then a 400×300 PNG,
//                 JPEG and GIF each cut to half its length (a download stopped halfway) chosen and saved; reopened.
//   (default: series, add and category)
// WALK=neighbour runs alone (fix in and out): sound covers still save and show: "History" a PNG, "Education" a JPEG,
// "Psychology" a subtitle with no file; the category "Social Sciences" a PNG; PART=add (alone): "Add Series" with a
// sound PNG, with a sound JPEG and with no file.
// Each run records every save's answer, whether the window stays open, its messages, the server log lines written
// during the save, the pictures shown, and the stored cover record (database).
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/series-damaged-cover-save-hangs/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature <feature>-3_5 --dataset <n> --reset
//               PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=<feature>-3_5 PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/series-damaged-cover-save-hangs/walk.js
const fs = require('fs');
const {forEachApp, launch, signIn, screen, record, idle, outFile, serverLog, sql} = require('../../../probe');
const {T, sleep, tidy, PNG, JPG, WEBP, damagedPng, photoPng, halfOf, photoJpgGif, pictures, openCategory, datasetCategories} = require('./lib.js');

const MODE = process.env.WALK || 'walk';
const PART = process.env.PART || 'all';

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    const run = process.env.PROBE_RUN ? `-${process.env.PROBE_RUN}` : '';
    const name = (s) => `${s}${run}-${app.name}`;
    const facts = {app: app.name, line: app.line || 'main', mode: MODE, steps: {}};
    const fact = (k, v) => {
        facts.steps[k] = v;
        console.log(`[fact] ${app.name} ${k}: ${JSON.stringify(v).slice(0, 2000)}`);
    };
    const file = (n, body) => {
        const p = outFile(n);
        fs.writeFileSync(p, body);
        return p;
    };
    const files = {cover: file('cover.png', PNG), damaged: file('damaged.png', damagedPng()), jpg: file('cover.jpg', JPG), webp: file('photo.png', WEBP), webpJpg: file('photo.jpg', WEBP), webpOwn: file('photo.webp', WEBP)};
    const log = serverLog(app);
    const {page, close} = await launch(app);
    const step = async (label, action) => {
        try {
            const out = await action();
            fact(label, out === undefined ? 'done' : out);
        } catch (e) {
            fact(`${label} threw`, String(e.message).split('\n')[0]);
        }
        await idle(page).catch(() => null);
    };
    const noticeSel = '.app__notifications .pkpNotification';
    const markNotices = () =>
        page.evaluate((sel) => document.querySelectorAll(sel).forEach((n) => n.setAttribute('data-h13f-seen', '1')), noticeSel).catch(() => null);
    const freshNotices = async (ms) => {
        const fresh = page.locator(`${noticeSel}:not([data-h13f-seen])`);
        await fresh.first().waitFor({state: 'visible', timeout: ms}).catch(() => null);
        return (await fresh.allInnerTexts()).map(tidy);
    };
    const dialogs = [];
    page.on('dialog', (d) => {
        dialogs.push(d.message());
        d.dismiss().catch(() => null);
    });

    // ---------------------------------------------------------------- the series window (OMP)
    const {SectionsTab} = require('../../../pages/SectionsPages.js');
    const series = new SectionsTab(page, app.contextPath, {tab: 'Series', addLabel: 'Add Series', formId: 'seriesForm'});
    let win = null;
    const seriesWindow = () =>
        page.evaluate(() => {
            const visible = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
            const form = document.querySelector('form#seriesForm');
            if (!form || !visible(form)) return {windowOpen: false};
            const save = form.querySelector('button.submitFormButton');
            const spinner = form.querySelector('.pkp_spinner');
            return {
                windowOpen: true,
                saveDisabled: save ? save.disabled : null,
                spinnerShown: spinner ? spinner.classList.contains('is_visible') && visible(spinner) : false,
                under: [...form.querySelectorAll('label.error')].filter(visible).map((l) => l.textContent.trim()),
                inForm: [...form.querySelectorAll('#formErrors li, .pkp_form_error')].filter(visible).map((e) => e.textContent.replace(/\s+/g, ' ').trim()),
                subtitle: (form.querySelector('[name="subtitle[en]"]') || {}).value,
                ticked: [...form.querySelectorAll('input[type=checkbox]:checked')].map((b) => (b.closest('label') || b.parentElement).textContent.replace(/\s+/g, ' ').trim()),
            };
        });
    const openSeries = async (title) => {
        await series.goto();
        win = await series.openEdit(title);
        await idle(page);
        return {...(await seriesWindow()), currentImage: await pictures(page, page.locator('form#seriesForm #coverImagePreview'))};
    };
    const uploadSeries = async (path) => {
        const box = win.form().locator('#coverImage .pkp_controller_fileUpload, #plupload').first();
        const input = win.form().locator('input[type=file]').first();
        const answered = page
            .waitForResponse((r) => r.request().method() === 'POST' && /upload-image/.test(r.url()), {timeout: 15_000})
            .then((r) => r.status())
            .catch(() => null);
        await input.setInputFiles(path);
        const upload = await answered;
        await sleep(1000);
        await idle(page).catch(() => null);
        return {upload, box: tidy(await box.innerText().catch(() => ''))};
    };
    const saveSeries = async () => {
        await markNotices();
        const from = log.mark();
        const answered = page.waitForResponse((r) => r.request().method() === 'POST' && /update-series/.test(r.url()), {timeout: T});
        await win.saveButton().click();
        const response = await answered;
        const body = (await response.text().catch(() => '')).slice(0, 300);
        await idle(page).catch(() => null);
        const notices = await freshNotices(6_000);
        await sleep(2500);
        return {status: response.status(), body, ...(await seriesWindow()), notices, dialogs: dialogs.splice(0), serverLog: log.since(from).map((l) => l.slice(0, 400)).slice(0, 12)};
    };
    const cancelSeries = async () => {
        if (await win.form().isVisible().catch(() => false)) {
            await win.cancelLink().click().catch(() => null);
            await win.form().waitFor({state: 'hidden', timeout: 10_000}).catch(() => null);
        }
        return {windowOpen: await win.form().isVisible().catch(() => false), dialogs: dialogs.splice(0)};
    };
    // The "Categories" and "Editorial Assignments" boxes the Steps tick.
    const tick = async (editor = 'David Buskins') => {
        const out = {};
        for (const label of ['Applied Science', `Assign ${editor} as Series editor`]) {
            const box = win.checkbox(label);
            out[label] = (await box.isChecked()) ? 'already ticked' : await box.check().then(() => 'ticked');
        }
        return out;
    };
    const table = async () => (await series.titleCells().allInnerTexts()).map(tidy);
    // "Add Series" (the tab is open): the window filled in, a picture chosen or not.
    const addSeries = async ({title, path, picture = null, ticks = false}) => {
        win = await series.openAdd();
        await idle(page);
        await win.type('title[en]', title);
        await win.box('path').fill(path);
        return {ticks: ticks ? await tick() : null, upload: picture ? await uploadSeries(picture) : null};
    };
    const storedSeries = (path) =>
        sql(app, `select series_id, image from series where path = '${path}'`);
    const seriesPage = async (path) => {
        await page.goto(app.url(`/index.php/${app.contextPath}/catalog/series/${path}`));
        await idle(page).catch(() => null);
        return pictures(page, page.locator('.pkp_structure_main'));
    };

    // ---------------------------------------------------------------- the category window (all apps)
    const saveCategory = async (cat) => {
        await markNotices();
        const from = log.mark();
        const answer = await cat.save();
        const notices = await freshNotices(6_000);
        await sleep(2000);
        return {...answer, windowOpen: await cat.isOpen(), errors: await cat.errors(), notices, dialogs: dialogs.splice(0), serverLog: log.since(from).map((l) => l.slice(0, 400)).slice(0, 12)};
    };
    const storedCategory = (path) => sql(app, `select category_id, path, image from categories where path = '${path}'`);
    let cat = null;
    const CAT = datasetCategories(app);

    try {
        await step('1 sign in as rvaca', () => signIn(page, 'rvaca'));
        if (MODE === 'walk') {
            if (app.name === 'omp' && PART === 'truncated') {
                // A download stopped halfway: a 400×300 PNG, JPEG and GIF each cut to half, as "Cover Image" of a
                // series that has a sound cover ("Political Economy", "History", "Education").
                const path = require('path');
                const cut = photoJpgGif(path.dirname(files.cover));
                const halves = {png: file('truncated.png', halfOf(photoPng())), jpg: file('truncated.jpg', cut.jpg), gif: file('truncated.gif', cut.gif)};
                for (const [title, sp, kind] of [['Political Economy', 'pe', 'png'], ['History', 'his', 'jpg'], ['Education', 'ed', 'gif']]) {
                    await step(`t "${title}" Edit, cover.png, Save`, async () => {
                        await openSeries(title);
                        await uploadSeries(files.cover);
                        const out = await saveSeries();
                        await cancelSeries();
                        return {status: out.status, windowOpen: out.windowOpen};
                    });
                    await step(`t "${title}" Edit, truncated.${kind}, Save`, async () => {
                        await openSeries(title);
                        const up = await uploadSeries(halves[kind]);
                        return {upload: up, save: await saveSeries()};
                    });
                    record(name(`t-${kind}-saved`), await screen(page));
                    await step(`t "${title}" Cancel`, cancelSeries);
                    await step(`t "${title}" reload, Edit`, () => openSeries(title));
                    await step(`t "${title}" Cancel again`, cancelSeries);
                    fact(`t "${title}" stored image (database)`, storedSeries(sp));
                    await step(`t "${title}" series page`, () => seriesPage(sp));
                }
            }
            if (app.name === 'omp' && ['all', 'add'].includes(PART)) {
                const S = {title: 'Test Series', path: 'test-series'};
                await step('a1 Series', async () => {
                    await series.goto();
                    return table();
                });
                await step('a2 Add Series, Title, Path, two ticks, damaged.png', () => addSeries({...S, picture: files.damaged, ticks: true}));
                await step('a2 Save', saveSeries);
                record(name('a2-saved'), await screen(page));
                await step('a3 Cancel', cancelSeries);
                await step('a3 the table', async () => {
                    await sleep(2000);
                    return table();
                });
                record(name('a3-table'), await screen(page));
                await step('a4 Add Series again, the same Title and Path, no picture', () => addSeries(S));
                await step('a4 Save', saveSeries);
                record(name('a4-saved'), await screen(page));
                await step('a5 Cancel', cancelSeries);
                await step('a5 reload, the table', async () => {
                    await series.goto();
                    return table();
                });
                await step('a6 Edit', () => openSeries(S.title));
                record(name('a6-reopened'), await screen(page));
                fact('a6 stored image (database)', storedSeries(S.path));
                await step('a7 Upload File: cover.png', () => uploadSeries(files.cover));
                await step('a7 Save', saveSeries);
                await step('a7 Cancel if open', cancelSeries);
                await step('a7 Edit again', () => openSeries(S.title));
                await step('a7 Cancel', cancelSeries);
                // The opposites: a sound picture; a second try with another path.
                await step('ac Add Series with cover.png and two ticks (control)', () => addSeries({title: 'Test Sound', path: 'test-sound', picture: files.cover, ticks: true}));
                await step('ac Save', saveSeries);
                await step('ac the table, no reload', table);
                await step('ac Cancel if open', cancelSeries);
                await step('ac Edit', () => openSeries('Test Sound'));
                await step('ac Cancel', cancelSeries);
            }
            if (app.name === 'omp' && ['all', 'add', 'retry'].includes(PART)) {
                await step('ao Series', async () => {
                    await series.goto();
                    return table();
                });
                await step('ao Add Series with damaged.png', () => addSeries({title: 'Test Twice', path: 'test-twice', picture: files.damaged}));
                await step('ao Save', saveSeries);
                await step('ao Cancel', cancelSeries);
                await step('ao Add Series again, another Path', () => addSeries({title: 'Test Twice', path: 'test-twice-2', picture: files.cover}));
                await step('ao Save again', saveSeries);
                await step('ao the table, no reload', table);
                record(name('ao-table'), await screen(page));
                await step('ao Cancel if open', cancelSeries);
                await step('ao reload, the table', async () => {
                    await series.goto();
                    return table();
                });
            }
            if (app.name === 'omp' && PART === 'add-refused') {
                await step('ar Series', () => series.goto());
                await step('ar Add Series with damaged.png', () => addSeries({title: 'Test Refused', path: 'test-refused', picture: files.damaged, ticks: true}));
                await step('ar Save', saveSeries);
                record(name('ar-refused'), await screen(page));
                await step('ar Upload File: cover.png in the same window', () => uploadSeries(files.cover));
                await step('ar Save again', saveSeries);
                await step('ar the table, no reload', table);
                await step('ar Cancel if open', cancelSeries);
                await step('ar Edit', () => openSeries('Test Refused'));
                await step('ar Cancel', cancelSeries);
            }
            if (app.name === 'omp' && ['all', 'series'].includes(PART)) {
                await step('3 Edit "Library & Information Studies"', () => openSeries('Library & Information Studies'));
                await step('4 Subtitle "Test first"', () => win.type('subtitle[en]', 'Test first').then(() => 'typed'));
                await step('4 tick a category and an editor', () => tick('Minoti Inoue'));
                await step('5 Upload File: damaged.png', () => uploadSeries(files.damaged));
                record(name('s5-uploaded'), await screen(page));
                await step('6 Save', saveSeries);
                record(name('s6-saved'), await screen(page));
                await step('7 Cancel', cancelSeries);
                await step('7 reload, Edit', () => openSeries('Library & Information Studies'));
                fact('7 stored image (database)', storedSeries('lis'));
                await step('8 Upload File: cover.png (control)', () => uploadSeries(files.cover));
                await step('8 Save (control)', saveSeries);
                await step('8a Cancel if open', cancelSeries);
                await step('9 Edit', () => openSeries('Library & Information Studies'));
                record(name('s9-reopened'), await screen(page));
                fact('9 stored image (database)', storedSeries('lis'));
                await step('9 Subtitle "Test second"', () => win.box('subtitle[en]').fill('Test second').then(() => 'typed'));
                await step('9 Upload File: damaged.png', () => uploadSeries(files.damaged));
                await step('9 Save', saveSeries);
                record(name('s9-saved'), await screen(page));
                await step('10 Cancel', cancelSeries);
                await step('10 reload, Edit', () => openSeries('Library & Information Studies'));
                record(name('s10-reopened'), await screen(page));
                fact('10 stored image (database)', storedSeries('lis'));
                await step('10a Cancel', cancelSeries);
                await step('10 the series page catalog/series/lis', () => seriesPage('lis'));
                record(name('s10-series-page'), await screen(page));
                // 11-12 (refresh 2026-11-03): the broken picture's "Delete" clears the cover, though its message says
                // it failed (the message is U17 OMP11's report, series-cover-delete-raw-code).
                await step('11 Edit', () => openSeries('Library & Information Studies'));
                await step('11 Delete under the broken picture, OK', async () => {
                    const link = page.locator('form#seriesForm #coverImagePreview').getByRole('link', {name: 'Delete', exact: true});
                    if (!(await link.isVisible().catch(() => false))) return {deleteLink: false};
                    const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you wish to delete this item?'});
                    await link.click();
                    await confirm.waitFor({state: 'visible', timeout: T});
                    const answered = page.waitForResponse((r) => r.request().method() === 'POST' && /delete-image/.test(r.url()), {timeout: T});
                    dialogs.splice(0);
                    await confirm.getByRole('button', {name: 'OK', exact: true}).click();
                    const r = await answered;
                    const body = (await r.text().catch(() => '')).slice(0, 300);
                    await sleep(2500);
                    const out = {status: r.status(), body, browserMessages: dialogs.splice(0), confirmStillOpen: await confirm.isVisible().catch(() => false),
                        currentImage: await pictures(page, page.locator('form#seriesForm #coverImagePreview'))};
                    record(name('s11-deleted'), await screen(page));
                    if (out.confirmStillOpen) await confirm.getByRole('button', {name: 'Cancel', exact: true}).click().catch(() => null);
                    await sleep(1000);
                    return out;
                });
                fact('11 stored image (database)', storedSeries('lis'));
                await step('11a Cancel', cancelSeries);
                await step('12 reload, Edit', async () => ({
                    ...(await openSeries('Library & Information Studies')),
                    uploadFile: await win.form().getByText('Upload File').count(),
                }));
                record(name('s12-reopened'), await screen(page));
                await step('12a Cancel', cancelSeries);
                await step('12 the series page catalog/series/lis', () => seriesPage('lis'));
            }
            if (app.name === 'omp' && PART === 'webp') {
                await step('w "Political Economy" Edit, cover.png', async () => {
                    await openSeries('Political Economy');
                    return uploadSeries(files.cover);
                });
                await step('w "Political Economy" Save', saveSeries);
                await step('w "Political Economy" Cancel if open', cancelSeries);
                await step('w "Political Economy" Edit, photo.webp under its own name', async () => {
                    const before = await openSeries('Political Economy');
                    return {before, upload: await uploadSeries(files.webpOwn)};
                });
                await step('w "Political Economy" Cancel', cancelSeries);
                await step('w "Political Economy" Edit, photo.jpg (WebP), Subtitle', async () => {
                    await openSeries('Political Economy');
                    await win.type('subtitle[en]', 'Test WebP');
                    return uploadSeries(files.webpJpg);
                });
                await step('w "Political Economy" Save photo.jpg', saveSeries);
                record(name('w-series-saved'), await screen(page));
                await step('w "Political Economy" Cancel again', cancelSeries);
                await step('w "Political Economy" reload, Edit', () => openSeries('Political Economy'));
                await step('w "Political Economy" Cancel at last', cancelSeries);
                fact('w "Political Economy" stored image (database)', storedSeries('pe'));
                await step('w "Political Economy" series page', () => seriesPage('pe'));
                await step('w Add Series with photo.png (WebP)', async () => {
                    await series.goto();
                    return addSeries({title: 'Test WebP', path: 'test-webp', picture: files.webp, ticks: true});
                });
                await step('w Add Series Save', saveSeries);
                await step('w Add Series Cancel', cancelSeries);
                await step('w Add Series the table', table);
                await step('w Add Series again, no picture', () => addSeries({title: 'Test WebP', path: 'test-webp'}));
                await step('w Add Series Save again', saveSeries);
                await step('w Add Series Cancel again', cancelSeries);
                await step('w Add Series reload, the table', async () => {
                    await series.goto();
                    return table();
                });
            }
            if (PART === 'webp' || PART === 'category-retry') {
                const [title, path, f] = PART === 'webp' ? ['Test WebP', 'test-webp', files.webp] : ['Test Category', 'test-category', files.damaged];
                const add = async (picture) => {
                    cat = await openCategory(page, app, {add: true});
                    await cat.fill({title, path});
                    return picture ? cat.upload(picture) : 'no picture';
                };
                await step('w Add Category', () => add(f));
                await step('w Add Category Save', () => saveCategory(cat));
                record(name('w-category-add'), await screen(page));
                await step('w Add Category close', () => cat.close());
                fact('w Add Category stored (database)', storedCategory(path));
                await step('w Add Category again, no picture', () => add(null));
                await step('w Add Category Save again', () => saveCategory(cat));
                await step('w Add Category close again', () => cat.close());
                fact('w Add Category stored at last (database)', storedCategory(path));
            }
            if (PART === 'webp') {
                const catPath = CAT.steps === 'History' ? 'history' : 'applied-science';
                await step(`w "${CAT.steps}" cover.png`, async () => {
                    cat = await openCategory(page, app, {name: CAT.steps});
                    return cat.upload(files.cover);
                });
                await step(`w "${CAT.steps}" Save`, () => saveCategory(cat));
                await step(`w "${CAT.steps}" close`, () => cat.close());
                await step(`w "${CAT.steps}" photo.png (WebP)`, async () => {
                    cat = await openCategory(page, app, {name: CAT.steps});
                    return {before: await pictures(page, cat.root()), upload: await cat.upload(files.webp)};
                });
                await step(`w "${CAT.steps}" Save photo.png`, () => saveCategory(cat));
                record(name('w-category-saved'), await screen(page));
                await step(`w "${CAT.steps}" close again`, () => cat.close());
                await step(`w "${CAT.steps}" reopened`, async () => {
                    cat = await openCategory(page, app, {name: CAT.steps});
                    return pictures(page, cat.root());
                });
                await step(`w "${CAT.steps}" close at last`, () => cat.close());
                fact(`w "${CAT.steps}" stored (database)`, storedCategory(catPath));
            }
            if (['all', 'category'].includes(PART)) {
                await step('11 Categories, Add Category', async () => {
                    cat = await openCategory(page, app, {add: true});
                    return cat.kind;
                });
                await step('12 Name, Path', () => cat.fill({title: 'Test Category', path: 'test-category'}).then(() => 'filled'));
                await step('12 Cover Image: damaged.png', () => cat.upload(files.damaged));
                await step('12 Save', () => saveCategory(cat));
                record(name('c12-saved'), await screen(page));
                if (!app.line || app.line === 'main') await step('12 Save again in the open window (main)', () => saveCategory(cat));
                await step('12a close', () => cat.close());
                await step('12b list after a reload', async () => {
                    const {CategoriesTab} = require('../../../pages/CategoriesPages.js');
                    const tab = new CategoriesTab(page, app.contextPath);
                    await page.goto(app.url(tab.url()));
                    await page.locator('#categories-button').click();
                    await sleep(2000);
                    return (await page.locator('#categories').innerText().catch(() => '')).split('\n').map(tidy).filter((t) => /Test Category/.test(t));
                });
                fact('12 stored (database)', storedCategory('test-category'));
                await step(`13 Edit "${CAT.steps}"`, async () => {
                    cat = await openCategory(page, app, {name: CAT.steps});
                    return cat.kind;
                });
                await step('13 Cover Image: cover.png (control)', () => cat.upload(files.cover));
                await step('13 Save (control)', () => saveCategory(cat));
                await step('13a close', () => cat.close());
                fact('13 stored (database)', storedCategory(CAT.steps === 'History' ? 'history' : 'applied-science'));
                await step(`14 Edit "${CAT.steps}"`, async () => {
                    cat = await openCategory(page, app, {name: CAT.steps});
                    return {kind: cat.kind, pictures: await pictures(page, cat.root())};
                });
                await step('14 Cover Image: damaged.png', () => cat.upload(files.damaged));
                await step('14 Save', () => saveCategory(cat));
                record(name('c14-saved'), await screen(page));
                await step('14a close', () => cat.close());
                await step(`15 reload, Edit "${CAT.steps}"`, async () => {
                    cat = await openCategory(page, app, {name: CAT.steps});
                    return {kind: cat.kind, pictures: await pictures(page, cat.root())};
                });
                record(name('c15-reopened'), await screen(page));
                fact('15 stored (database)', storedCategory(CAT.steps === 'History' ? 'history' : 'applied-science'));
                await step('15a close', () => cat.close());
            }
        } else {
            // The neighbour: sound covers and a save with no file still go through.
            if (app.name === 'omp' && PART === 'add') {
                await step('n Series', () => series.goto());
                for (const [title, path, f] of [['Test NB PNG', 'test-nb-png', files.cover], ['Test NB JPEG', 'test-nb-jpeg', files.jpg], ['Test NB none', 'test-nb-none', null]]) {
                    await step(`n Add Series "${title}"`, () => addSeries({title, path, picture: f, ticks: true}));
                    await step(`n "${title}" Save`, saveSeries);
                    await step(`n "${title}" the table, no reload`, table);
                    await step(`n "${title}" Cancel if open`, cancelSeries);
                    await step(`n "${title}" Edit`, () => openSeries(title));
                    await step(`n "${title}" Cancel`, cancelSeries);
                }
                return;
            }
            if (app.name === 'omp') {
                for (const [title, path, f] of [['History', 'his', files.cover], ['Education', 'ed', files.jpg]]) {
                    await step(`n Edit "${title}"`, () => openSeries(title));
                    await step(`n "${title}" Upload File: ${f.split('/').pop()}`, () => uploadSeries(f));
                    await step(`n "${title}" Save`, saveSeries);
                    await step(`n "${title}" Cancel if open`, cancelSeries);
                    await step(`n "${title}" Edit again`, () => openSeries(title));
                    await step(`n "${title}" Cancel`, cancelSeries);
                    await step(`n "${title}" series page`, () => seriesPage(path));
                }
                await step('n Edit "Psychology"', () => openSeries('Psychology'));
                await step('n "Psychology" Subtitle, no file', () => win.box('subtitle[en]').fill('Test nb').then(() => 'typed'));
                await step('n "Psychology" Save', saveSeries);
                await step('n "Psychology" Cancel if open', cancelSeries);
                await step('n "Psychology" Edit again', () => openSeries('Psychology'));
                await step('n "Psychology" Cancel', cancelSeries);
            }
            await step(`n Edit "${CAT.neighbour}"`, async () => {
                cat = await openCategory(page, app, {name: CAT.neighbour});
                return cat.kind;
            });
            await step(`n "${CAT.neighbour}" Cover Image: cover.png`, () => cat.upload(files.cover));
            await step(`n "${CAT.neighbour}" Save`, () => saveCategory(cat));
            await step(`n "${CAT.neighbour}" close`, () => cat.close());
            await step(`n Edit "${CAT.neighbour}" again`, async () => {
                cat = await openCategory(page, app, {name: CAT.neighbour});
                return {pictures: await pictures(page, cat.root())};
            });
            await step(`n "${CAT.neighbour}" close again`, () => cat.close());
            fact('n stored (database)', storedCategory(CAT.neighbour === 'Biology' ? 'biology' : 'social-sciences'));
        }
    } finally {
        record(name(MODE === 'walk' ? `facts-${PART}` : PART === 'add' ? `${MODE}-add-facts` : `${MODE}-facts`), facts);
        await close();
    }
});
