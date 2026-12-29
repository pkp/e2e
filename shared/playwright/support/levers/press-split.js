/**
 * A lever for `PLAYWRIGHT_LEVER` (../throttle.js): one named answer lands
 * between the button-down and the button-up of one named press, so an
 * answer that moves the button loses the click, as it now and then does on
 * a loaded runner. Nothing in the page is changed. Never in CI.
 *
 *   PRESS_ON=<regex>  the press, matched against the locator's text
 *   LAND_URL=<regex>  the request whose answer is held for it
 *   MODE=split        (default) lands between down and up; `gap` lands it
 *                     before the button-down, `hold` only holds the answer:
 *                     the two controls, which stay green when the lost
 *                     click is the cause
 *   MAX_MS=<ms>       how long an answer is held when no press comes (3000)
 *   LEVER_LOG=<file>  one line per press; `inFlight` 1 means the answer was
 *                     still to come at the press, 0 that the test waited
 */
const fs = require('fs');
if (!process.env.PRESS_ON || !process.env.LAND_URL) {
    throw new Error('press-split.js needs PRESS_ON and LAND_URL');
}
const re = new RegExp(process.env.PRESS_ON);
const landUrl = new RegExp(process.env.LAND_URL);
const mode = process.env.MODE || 'split';
const max = Number(process.env.MAX_MS || 3000);
const log = (o) => process.env.LEVER_LOG && fs.appendFileSync(process.env.LEVER_LOG, JSON.stringify(o) + '\n');
let slow = false;
let patched = false;
const held = new Set();
let state = {asked: 0, answered: 0};
let releasing = false;
module.exports = async (context) => {
    state = {asked: 0, answered: 0};
    const mine = state;
    await context.route(landUrl, async (route) => {
        mine.asked++;
        const response = await route.fetch().catch(() => null);
        if (!response) return;
        if (releasing) { await route.fulfill({response}).catch(() => {}); mine.answered++; return; }
        await new Promise((resolve) => {
            const done = () => { held.delete(done); clearTimeout(t); resolve(); };
            const t = setTimeout(done, max);
            held.add(done);
        });
        await route.fulfill({response}).catch(() => {});
        mine.answered++;
    });
    context.on('page', (page) => {
        const impl = page._connection.toImpl(page);
        const mouse = Object.getPrototypeOf(impl.mouse);
        if (!mouse.__split) {
            mouse.__split = true;
            const click = mouse.click;
            mouse.click = async function (progress, x, y, options = {}) {
                if (!slow || mode === 'hold') return click.call(this, progress, x, y, options);
                // The answer still to come at the press: 1. A fixed page object presses with 0.
                const inFlight = Number(state.answered === 0);
                const land = async () => {
                    if (!inFlight) return;
                    releasing = true;
                    for (const go of [...held]) go();
                    for (let i = 0; i < 100 && state.answered === 0; i++) await progress.wait(50);
                    releasing = false;
                    await progress.wait(300);
                };
                if (mode === 'gap') { await land(); await click.call(this, progress, x, y, options); }
                else {
                    await this.move(progress, x, y, {forClick: true});
                    await this.down(progress, {...options, clickCount: 1});
                    await land();
                    await this.up(progress, {...options, clickCount: 1});
                }
                log({mode, inFlight});
            };
        }
        if (patched) return;
        patched = true;
        const proto = Object.getPrototypeOf(page.locator('body'));
        const act = proto.click;
        proto.click = async function (...a) {
            slow = re.test(String(this));
            try { return await act.apply(this, a); } finally { slow = false; }
        };
    });
};
