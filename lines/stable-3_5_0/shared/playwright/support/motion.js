/**
 * @file lib/pkp/playwright/support/motion.js
 *
 * Disable UI animations and transitions in every page of a BrowserContext so
 * tests never wait on cosmetic motion — the side modal's 450ms reka-ui
 * slide-in/out is the big one (reka-ui keeps the closing DialogContent
 * mounted until animationend).
 *
 * Durations are forced to 0.01ms, NOT 0: Vue <Transition> and the
 * reka-ui/headlessui presence helpers wait on transitionend/animationend (or
 * read the computed duration), and a true 0 can mean "no event ever fires",
 * which would leave leaving elements mounted forever. 0.01ms still fires the
 * events, one frame later.
 *
 * Registered via context.addInitScript so it reaches every page and popup the
 * context opens; pairs with `reducedMotion: 'reduce'` in config-factory.js
 * for anything honoring prefers-reduced-motion.
 *
 * On stable-3_5_0 one motion heeds neither: `this.$scrollTo` of
 * vue-scrollto, a 500 ms requestAnimationFrame loop that `Steps.vue` starts
 * on every step change (the submission wizard, the decision pages, the
 * invitations) and `Form.vue` on a page change or a jump to an error.
 * `disableMotion` makes it jump at once, as `main`'s `useScrollTo` does
 * under reduced motion. Left running, it pulls the page back between
 * Playwright's check of a button and its press: the press lands on what
 * stands there then, and into a rich-text box's iframe it is lost without
 * a sound (U21 S3's "Save for Later").
 *
 * Shortened is not gone. An animation still starts at its first keyframe
 * and stays there until the browser has produced the frames that start it
 * and move its clock past 0.01ms: two or three frames, 12 to 31 ms on an
 * idle machine, longer on a loaded runner. A Vue side window's first
 * keyframe is `translateX(100%)` (ui-library `SideModalBody.vue`), so for
 * that long the whole window stands right of the viewport while
 * `toBeVisible()` already passes on it. Playwright's ordinary actions wait
 * that out (the "stable" check, and a retry on a target outside the
 * viewport); a forced action and a geometry read do not: `check({force:
 * true})` throws "Element is outside of the viewport" at once (U34 S3 on
 * CI, `.reports/flake-1012/u34s3-review-files-box/diagnosis.md`). Before
 * either, wait with `motionEnded(locator)` below.
 */

const DISABLE_MOTION_CSS = `
    *, *::before, *::after {
        transition-duration: 0.01ms !important;
        transition-delay: 0ms !important;
        animation-duration: 0.01ms !important;
        animation-delay: 0ms !important;
        animation-iteration-count: 1 !important;
    }
    html {
        scroll-behavior: auto !important;
    }
`;

/**
 * In the page: make vue-scrollto's `$scrollTo` arrive within its own call.
 * The library's code still computes and sets the position; only its frames
 * are handed to it at once, the second one past any duration. The app's own
 * Vue apps are patched when the document is parsed, those created later (a
 * legacy window's) as they are created.
 */
function jumpVueScrollTo() {
    const patch = (app) => {
        const globals = app && app.config && app.config.globalProperties;
        if (!globals || !globals.$scrollTo || globals.$scrollTo.pkpJump) {
            return;
        }
        const scrollTo = globals.$scrollTo;
        const jump = function (...args) {
            const raf = window.requestAnimationFrame;
            let time = 1;
            window.requestAnimationFrame = (step) => {
                time += 1e9;
                step(time);
                return 0;
            };
            try {
                return scrollTo.apply(this, args);
            } finally {
                window.requestAnimationFrame = raf;
            }
        };
        jump.pkpJump = true;
        globals.$scrollTo = jump;
    };
    document.addEventListener('DOMContentLoaded', () => {
        const pkp = /** @type {any} */ (window).pkp;
        if (!pkp || typeof pkp.pkpCreateVueApp !== 'function') {
            return;
        }
        Object.values((pkp.registry && pkp.registry._instances) || {}).forEach(patch);
        const create = pkp.pkpCreateVueApp;
        pkp.pkpCreateVueApp = function (...args) {
            const app = create.apply(this, args);
            patch(app);
            return app;
        };
    });
}

/**
 * Register the animation-disabling stylesheet on a BrowserContext, and the
 * jump that replaces vue-scrollto's animated scroll.
 * Call once per context, before its pages navigate.
 *
 * @param {import('@playwright/test').BrowserContext} context
 */
async function disableMotion(context) {
    await context.addInitScript((css) => {
        const inject = () => {
            // An XML document (an OAI or feed address, XSLT-rendered or
            // raw) has no <head>: nothing to style, and no page error.
            if (!document.head) {
                return;
            }
            // A page with its own Content-Security-Policy meta (PDF.js's
            // viewer.html: style-src 'self') refuses an inline <style> and
            // logs a console error that reads like the app's (U13 H09,
            // 2026-11-09): leave such a page unstyled.
            if (document.querySelector('meta[http-equiv="Content-Security-Policy" i]')) {
                return;
            }
            const style = document.createElement('style');
            style.setAttribute('data-pkp-test', 'disable-motion');
            style.textContent = css;
            document.head.appendChild(style);
        };
        // Init scripts run at document-start, before <head> exists.
        if (document.head) {
            inject();
        } else {
            document.addEventListener('DOMContentLoaded', inject);
        }
    }, DISABLE_MOTION_CSS);
    await context.addInitScript(jumpVueScrollTo);
}

/**
 * Wait until nothing moves the locator's element any more: every animation
 * and transition running on it or on an element around it (a side window's
 * slide-in above a row's box) has finished, so the element stands where a
 * person sees it. Call it before a forced action (`{force: true}` skips
 * Playwright's own wait and does not retry) or a geometry read
 * (`boundingBox()`, a computed position) on anything in a window or panel
 * that has just opened. It waits on the animations themselves, never on
 * time; one that never ends (an endless spinner) is left out, and one
 * cancelled under the wait counts as over.
 *
 * @param {import('@playwright/test').Locator} locator
 * @param {{timeout?: number}} [options]
 */
async function motionEnded(locator, {timeout = 30_000} = {}) {
    await locator.evaluate(
        (el, ms) => {
            // getAnimations() flushes pending style first, so an animation
            // of an element mounted in this same task is already listed.
            const moving = document.getAnimations().filter((a) => {
                const target = a.effect && /** @type {any} */ (a.effect).target;
                return target && target.contains(el) && Number.isFinite(Number(a.effect.getComputedTiming().endTime));
            });
            return new Promise((resolve, reject) => {
                const late = setTimeout(() => {
                    const names = moving
                        .filter((a) => a.playState !== 'finished')
                        .map((a) => /** @type {any} */ (a).animationName || /** @type {any} */ (a).transitionProperty || 'animation');
                    reject(new Error(`motionEnded: still moving after ${ms} ms (${names.join(', ')})`));
                }, ms);
                Promise.all(moving.map((a) => a.finished.catch(() => {}))).then(() => {
                    clearTimeout(late);
                    resolve();
                });
            });
        },
        timeout,
        {timeout}
    );
}

module.exports = {disableMotion, motionEnded};
