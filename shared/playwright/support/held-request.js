/**
 * @file playwright/support/held-request.js
 *
 * A state that stands only until a request's answer ("Saving", "Searching")
 * is read with that request held (patterns.md "Waiting strategy"): a wait
 * for an element looks a few times in the first quarter second and then
 * every 500 ms, so a short state can come and go between two looks, and a
 * wait that swallows its miss then sits out its whole timeout. That lost
 * ten seconds outlived the five of the page's notice in U70 S5 (flake
 * diagnosis 2027-01-01, u70s5).
 */

/**
 * Hold every request whose address matches `pattern` while `act` runs and
 * `read` reads the state, then let them go. `read` asserts the state; the
 * caller reads the answer.
 *
 * @param {import('@playwright/test').Page} page
 * @param {RegExp} pattern
 * @param {() => Promise<unknown>} act the press that sends the request
 * @param {() => Promise<unknown>} read the read of the state
 */
async function whileHeld(page, pattern, act, read) {
    /** @type {() => void} */
    let letGo = () => {};
    const released = new Promise((resolve) => {
        letGo = () => resolve(undefined);
    });
    const hold = async (/** @type {import('@playwright/test').Route} */ route) => {
        await released;
        // fallback(), not continue(): the harness's own levers hold requests too.
        await route.fallback().catch(() => {});
    };
    await page.route(pattern, hold);
    try {
        await act();
        await read();
    } finally {
        letGo();
        await page.unroute(pattern, hold);
    }
}

module.exports = {whileHeld};
