// Issue report docs/issues/pkp-lib-11769-long-comment-database-error.md: on MySQL and MariaDB a reader's comment,
// or the reason of a comment report, of more than 65,535 bytes ends in a server error.
//
//   PKP_E2E_LINE=mysql PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs \
//     shared/playwright/checks/issues/long-comment-database-error/walk.js [steps|nb]
//   (PKP_E2E_LINE=mariadb likewise; without a line on PostgreSQL). OJS only: OMP and OPS have no reader comments.
//
// Modes: steps (default), the report's Steps: a reader submits a comment of 70,000 letters, then reports another
//          reader's comment with a reason of 70,000 letters.
//        nb, what a fix must leave alone or let through: a short comment and a short report, a comment at the limit
//          (65,535 letters) and one letter over it, 40,000 Cyrillic letters (80,000 bytes), 14,000 "&" (stored as "&amp;",
//          70,000 bytes); then the moderator
//          opens the longest stored comment and approves it, and a visitor reads it.
// Seeded through the kit, as the Steps' preconditions: a journal with public comments on, a manager, an author, two
// readers, one published article with one approved comment. The rest goes through the screens.
// Fix trial: PROBE_RUN=fix (steps), nb-in / nb-out (nb).
const {forEachApp, launch, signIn, shot, record, sql, serverLog, tag} = require('../../../probe');
const L = require('./lib.js');
const MODE = process.argv.slice(2).find((a) => /^(steps|nb)$/.test(a)) || 'steps';
const LONG = 'word '.repeat(14000);

forEachApp(async (app) => {
    const out = {mode: MODE, line: app.line || 'main'}, t = tag('lr1228b'), log = serverLog(app);
    const step = (k, v) => { out[k] = v; record(`facts-${MODE}`, out); console.log(`${k}: ${JSON.stringify(v)}`); };
    const C = await app.api.createContext({
        tag: t, enablePublicComments: true,
        users: [{username: `${t}m`, roles: ['manager']}, {username: `${t}w`, roles: ['author']},
            {username: `${t}a`, roles: ['reader'], givenName: 'Ada', familyName: 'Holm'}, {username: `${t}b`, roles: ['reader'], givenName: 'Bo', familyName: 'Lind'}],
    });
    const ctx = C.path || t;
    const {submissionId: id} = await app.api.createSubmission({tag: `${t}s`, context: ctx, submitter: `${t}w`, title: `Article ${t}`, published: true,
        userComments: [{user: `${t}a`, text: 'A first comment by Ada', approved: true}]});
    const stored = () => sql(app, `select 'comment', octet_length(comment_text) from user_comments c join journals j on j.journal_id = c.context_id where j.path = '${ctx}'
        union all select 'report', octet_length(note) from user_comment_reports r join user_comments c on c.user_comment_id = r.user_comment_id join journals j on j.journal_id = c.context_id where j.path = '${ctx}'`).split('\n').filter(Boolean);
    step('server', sql(app, 'select version()'));
    step('seed', {ctx, id, stored: stored()});

    const reader = await launch(app), {page} = reader;
    try {
        await signIn(page, `${t}b`, {contextPath: ctx});
        let block = await L.openArticle(page, app, ctx, id);
        step('before', await L.comments(block));
        if (MODE === 'steps') {
            let from = log.mark();
            step('comment', await L.comment(page, block, LONG));
            step('commentLog', log.since(from).map((l) => L.flat(l)));
            await shot(page, 'after-comment');
            block = await L.openArticle(page, app, ctx, id);
            step('commentsReloaded', await L.comments(block));
            from = log.mark();
            step('report', await L.report(page, block, 'A first comment by Ada', LONG));
            step('reportLog', log.since(from).map((l) => L.flat(l)));
            await shot(page, 'after-report');
        } else {
            step('short', await L.comment(page, block, 'A short comment by Bo'));
            step('atLimit', await L.comment(page, block, `limit ${'x'.repeat(65529)}`));
            step('oneOver', await L.comment(page, block, `over1 ${'x'.repeat(65530)}`));
            step('cyrillic', await L.comment(page, block, `слово ${'ж'.repeat(39994)}`));
            step('ampersands', await L.comment(page, block, '&'.repeat(14000)));
            step('shortReport', await L.report(page, block, 'A first comment by Ada', 'A short reason'));
            block = await L.openArticle(page, app, ctx, id);
            step('commentsReloaded', await L.comments(block));
            const manager = await launch(app);
            try {
                await signIn(manager.page, `${t}m`, {contextPath: ctx});
                const starts = out.cyrillic.status === 200 ? 'слово ' : 'limit ';
                step('moderator', {comment: starts, ...(await L.moderate(manager.page, app, ctx, starts.trim(), {approve: true}))});
                await shot(manager.page, 'moderator');
            } finally { await manager.close(); }
            const visitor = await launch(app);
            try {
                await visitor.page.goto(app.url(`/index.php/${ctx}/en/article/view/${id}`));
                await visitor.page.locator('#public-comments article').first().waitFor();
                step('visitor', await L.comments(visitor.page.locator('#public-comments')));
            } finally { await visitor.close(); }
        }
        step('stored', stored());
    } finally { await reader.close(); }
});
