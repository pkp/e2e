// U40 on stable-3_5_0, beside k3.js (2026-12-30, two runs on each app): what "Save" on "Metadata" leaves on the page
// (a) when "Metadata" was reached from another publication page in the side menu, against "Metadata" opened first (the
// second language's column); (b) when a list holds terms in the second language alone (gone from the page, then deleted).
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U40-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 node bin/probe.js all <this file>
const L = require('./lib.js');
const {kit, sleep, locked, book, as, openPage, inputOf, chips, enter, save, stored} = L;

locked(async (app) => {
    const b = book(app, 'route');
    const open = [];
    try {
        const world = async (letter, two) => {
            const t = kit.tag(`u40tr${letter}`);
            const locales = two ? {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']} : {};
            await app.api.createContext({
                tag: t,
                context: locales,
                users: [
                    {username: `${t}mg`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'},
                    {username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'},
                ],
                ...(app.name === 'omp' ? {} : {sections: [{title: 'Items', abbrev: 'ITM', wordCount: 0}]}),
            });
            const u = await as(app, t, `${t}mg`);
            open.push(u);
            const sub = async (key, spec = {}) => {
                const s = await app.api.createSubmission({tag: `${t}${key}`, context: t, submitter: `${t}au`, title: `Route ${key}`, keywords: ['kelp'], ...spec});
                return {id: s.submissionId, pub: s.publicationId};
            };
            return {u, sub};
        };
        const drive = async (u, s, first, items) => {
            const o = {};
            await openPage(u, s.id, first);
            if (first !== 'Metadata') {
                await u.wf.selectPage('Metadata');
                await inputOf(u, 'keywords', 'en').waitFor();
                await sleep(1500);
            }
            o.before = await chips(inputOf(u, 'keywords', 'en'));
            o.added = (await enter(u, inputOf(u, 'keywords', 'en'), 'coral reef')).chips;
            o.save = await save(u, {items, watch: 5000});
            o.stored = stored(app, s.pub, 'submissionKeyword');
            await b.snap(u.page, `${first}-${items.length}`);
            o.second = await save(u, {items, watch: 3000});
            o.storedAfterSecond = stored(app, s.pub, 'submissionKeyword');
            await openPage(u, s.id, 'Metadata');
            o.reloaded = await chips(inputOf(u, 'keywords', 'en'));
            return o;
        };
        if (process.env.PROBE_RUN === 'r3') {
            // Two languages, a French keyword and no English one; then the stored French keyword, "Save" twice with nothing typed.
            const w = await world('g', true);
            const fr = [['keywords', 'en'], ['keywords', 'fr_CA']];
            const col = () => w.u.wf.primaryColumn();
            const french = async () => { await col().locator('.pkpFormLocales button').filter({hasText: 'French'}).click(); await sleep(700); };
            const shown = async (id) => (await col().locator(`.pkpFormGroup__locale--isVisible [id="${id}"]`).count()) > 0;
            for (const [key, first] of [['d', 'Metadata'], ['t', 'Title & Abstract']]) {
                const s = await w.sub(key, {keywords: []});
                await b.step(w.u.page, `no English keyword, from ${first}`, async () => {
                    const o = {};
                    await openPage(w.u, s.id, first);
                    if (first !== 'Metadata') { await w.u.wf.selectPage('Metadata'); await inputOf(w.u, 'keywords', 'en').waitFor(); await sleep(1500); }
                    await french();
                    o.added = (await enter(w.u, inputOf(w.u, 'keywords', 'fr_CA'), 'marées')).chips;
                    o.save = await save(w.u, {items: fr, watch: 4000});
                    o.columnOpen = await shown('metadata-keywords-control-fr_CA');
                    o.stored = stored(app, s.pub, 'submissionKeyword');
                    await b.snap(w.u.page, `only-french-${key}`);
                    // Reopened: the stored French keyword is read, then "Save" with nothing typed, twice.
                    await openPage(w.u, s.id, 'Metadata');
                    await french();
                    o.reopened = await chips(inputOf(w.u, 'keywords', 'fr_CA'));
                    o.again = await save(w.u, {items: fr, watch: 4000});
                    o.storedAgain = stored(app, s.pub, 'submissionKeyword');
                    if (!(await shown('metadata-keywords-control-fr_CA'))) await french();
                    o.chipsAgain = await chips(inputOf(w.u, 'keywords', 'fr_CA'));
                    o.last = await save(w.u, {items: fr, watch: 2000});
                    o.storedLast = stored(app, s.pub, 'submissionKeyword');
                    return o;
                });
            }
            // The other way round: "Title & Abstract" after "Metadata", its column at "Save".
            const c = await w.sub('c');
            for (const first of ['Title & Abstract', 'Metadata']) await b.step(w.u.page, `the column of Title & Abstract, from ${first}`, async () => {
                await openPage(w.u, c.id, first);
                if (first === 'Metadata') { await w.u.wf.selectPage('Title & Abstract'); await sleep(2500); }
                const id = 'titleAbstract-title-control-fr_CA';
                await french();
                const before = await shown(id);
                const r = await save(w.u, {watch: 3000});
                return {before, status: r.status, note: r.note, after: await shown(id)};
            });
            return;
        }
        if (process.env.PROBE_RUN !== 'r1') {
            // Two languages, a French term added once, French terms there already or not.
            const w = await world('f', true);
            const fr = [['keywords', 'en'], ['keywords', 'fr_CA']];
            for (const [key, first, published] of [['d', 'Metadata', false], ['t', 'Title & Abstract', false], ['p', 'Title & Abstract', true]]) {
                const s = await w.sub(key, published ? {published: true} : {});
                await b.step(w.u.page, `two languages, a French term, from ${first}${published ? ', published' : ''}`, async () => {
                    const o = {};
                    await openPage(w.u, s.id, first);
                    if (first !== 'Metadata') {
                        await w.u.wf.selectPage('Metadata');
                        await inputOf(w.u, 'keywords', 'en').waitFor();
                        await sleep(1500);
                    }
                    const column = () => w.u.wf.primaryColumn().locator('.pkpFormGroup__locale--isVisible [id="metadata-keywords-control-fr_CA"]').count();
                    await w.u.wf.primaryColumn().locator('.pkpFormLocales button').filter({hasText: 'French'}).click();
                    await sleep(700);
                    o.added = (await enter(w.u, inputOf(w.u, 'keywords', 'fr_CA'), 'marées')).chips;
                    o.save = await save(w.u, {items: fr, watch: 5000});
                    o.columnOpen = (await column()) > 0;
                    o.stored = stored(app, s.pub, 'submissionKeyword');
                    await b.snap(w.u.page, `french-${key}`);
                    o.second = await save(w.u, {items: fr, watch: 3000});
                    o.storedAfterSecond = stored(app, s.pub, 'submissionKeyword');
                    return o;
                });
            }
            return;
        }
        const one = await world('a', false);
        const two = await world('b', true);
        const en = [['keywords', 'en']];
        for (const first of ['Metadata', 'Title & Abstract', 'Permissions & Disclosure', 'Contributors']) {
            const s = await one.sub(first.slice(0, 2).toLowerCase());
            await b.step(one.u.page, `one language, from ${first}`, () => drive(one.u, s, first, en));
        }
        const p = await one.sub('pub', {published: true});
        await b.step(one.u.page, 'one language, published, from Title & Abstract', () => drive(one.u, p, 'Title & Abstract', en));
        const d = await two.sub('two');
        await b.step(two.u.page, 'two languages, from Title & Abstract', () => drive(two.u, d, 'Title & Abstract', en));
    } finally {
        for (const u of open) await u.close().catch(() => {});
    }
});
