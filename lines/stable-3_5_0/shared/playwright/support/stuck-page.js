/**
 * @file shared/playwright/support/stuck-page.js
 *
 * What a page that has stopped answering was doing, written into the red's
 * own files. Settings › Workflow has stopped answering within a second or
 * so of loading four times on CI, never on a machine of ours (OJS and OMP,
 * 2026-12-11 to 2026-12-31; docs/tracking/ci-triage.md "Settings › Workflow
 * stops answering just after it loads"): the server has answered
 * everything, and the page's snapshot times out. A loop in the page's
 * script and a stalled browser process look the same from outside, and
 * what tells them apart is gone once the context closes.
 *
 * A DevTools session opened after the page is stuck gets no answer while a
 * script loops, so `watchForStuckPages(context)` opens one, debugger on, as
 * a page goes to an address in WATCHED, and touches no other page.
 * `describeStuckPage(page)` then reads, from a page that no longer answers:
 * the script's stack, a few times over (a loop shows its functions; no
 * stack means no script is running, or the process is stalled), and what
 * each renderer process did in one second, thread by thread (Linux: state,
 * CPU ticks, the kernel wait). Both swallow their own failures: they assert
 * nothing and change no verdict.
 */
const fs = require('fs');

const WATCHED = /\/management\/settings\/workflow(?:[?#]|$)/;
const STACKS = 4;

/** @type {WeakMap<import('@playwright/test').Page, Promise<import('@playwright/test').CDPSession | null>>} */
const sessions = new WeakMap();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The promise's value, or null when it fails or takes longer than `ms`. */
function within(promise, ms) {
    return Promise.race([Promise.resolve(promise).catch(() => null), sleep(ms).then(() => null)]);
}

/**
 * Open the debugger session on every page of the context that goes to a
 * watched address. The debugger comes on as the document starts and stays
 * on: switched on after the load it costs the page over a second each
 * time, this way about a quarter of one.
 *
 * @param {import('@playwright/test').BrowserContext} context
 */
function watchForStuckPages(context) {
    context.on('page', (page) => {
        page.on('framenavigated', (frame) => {
            if (frame !== page.mainFrame() || sessions.has(page) || !WATCHED.test(frame.url())) {
                return;
            }
            sessions.set(
                page,
                (async () => {
                    const cdp = await context.newCDPSession(page);
                    await cdp.send('Debugger.enable');
                    return cdp;
                })().catch(() => null)
            );
        });
    });
}

/** A process's threads: `{tid: {name, state, ticks, wait}}`; empty off Linux. */
function threads(pid) {
    const out = {};
    try {
        for (const tid of fs.readdirSync(`/proc/${pid}/task`)) {
            const stat = fs.readFileSync(`/proc/${pid}/task/${tid}/stat`, 'utf8');
            const rest = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
            let wait = '';
            try {
                wait = fs.readFileSync(`/proc/${pid}/task/${tid}/wchan`, 'utf8');
            } catch {
                // not readable here
            }
            out[tid] = {name: stat.slice(stat.indexOf('(') + 1, stat.lastIndexOf(')')), state: rest[0], ticks: Number(rest[11]) + Number(rest[12]), wait};
        }
    } catch {
        // not Linux, or the process is gone
    }
    return out;
}

/** What each renderer process did in one second. */
async function rendererLines(page) {
    const browser = page.context().browser();
    const cdp = browser && (await within(browser.newBrowserCDPSession(), 2_000));
    const info = cdp && (await within(cdp.send('SystemInfo.getProcessInfo'), 2_000));
    if (!info) {
        return ['renderers: not readable'];
    }
    const pids = info.processInfo.filter((p) => p.type === 'renderer').map((p) => p.id);
    const before = pids.map(threads);
    await sleep(1_000);
    const lines = [];
    pids.forEach((pid, i) => {
        const after = threads(pid);
        lines.push(`renderer ${pid}, CPU ticks (1/100 s) in one second:`);
        for (const [tid, now] of Object.entries(after)) {
            const used = now.ticks - (before[i][tid] ? before[i][tid].ticks : 0);
            // The main thread always; another only when it is not idle.
            if (tid === String(pid) || used > 0 || now.state !== 'S') {
                lines.push(`  ${tid === String(pid) ? 'main' : now.name}: ${used}, state ${now.state}, wait ${now.wait || '-'}`);
            }
        }
    });
    await within(cdp.detach(), 1_000);
    return lines;
}

/** The script's stack, STACKS times over. */
async function stackLines(cdp) {
    const lines = [];
    for (let i = 0; i < STACKS; i++) {
        const paused = new Promise((resolve) => cdp.once('Debugger.paused', resolve));
        cdp.send('Debugger.pause').catch(() => {});
        const stop = await within(paused, 2_000);
        if (!stop) {
            lines.push('script: no stack in 2 s (no script is running, or the process is stalled)');
            break;
        }
        lines.push(`script stack ${i + 1}:`);
        for (const f of stop.callFrames.slice(0, 30)) {
            lines.push(`  ${f.functionName || '(anonymous)'} ${f.url.split('/').pop()}:${f.location.lineNumber + 1}:${(f.location.columnNumber || 0) + 1}`);
        }
        await within(cdp.send('Debugger.resume'), 1_000);
        await sleep(100);
    }
    return lines;
}

/**
 * What a page that no longer answers is doing, as text; '' when the page
 * answers after all, or is not one of the watched.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<string>}
 */
async function describeStuckPage(page) {
    try {
        const cdp = await within(sessions.get(page), 1_000);
        if (!cdp || (await within(page.evaluate(() => true), 1_000))) {
            return '';
        }
        // The processes first: a pause changes what the main thread does.
        const lines = [...(await rendererLines(page)), ...(await stackLines(cdp))];
        return `# The page did not answer (support/stuck-page.js)\n${lines.map((l) => `# ${l}`).join('\n')}\n`;
    } catch (error) {
        return `# The page did not answer; not described: ${String(error).split('\n')[0]}\n`;
    }
}

module.exports = {watchForStuckPages, describeStuckPage};
