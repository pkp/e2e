/**
 * @file shared/playwright/support/error-list.js
 *
 * Where a refused Register page opens. The refusal list's own script jumps
 * to it (`location.hash = "formErrors"`) while the page is still being laid
 * out and in some loads stops 40 px short, so the list is the first thing
 * in the window but for the line "Required fields are marked with an
 * asterisk: *" above it (ci-triage "OMP U02 S2's first error 40 px below
 * the window's top").
 */
const {expect} = require('@playwright/test');

/**
 * Waits until the list's top is at the window's top, or no further down
 * than the "Required fields…" line and the gap under it reach.
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} list
 */
async function expectFirstInWindow(page, list) {
    const requiredLine = page
        .locator('.page_register > p')
        .filter({hasText: 'Required fields are marked with an asterisk: *'});
    await expect(requiredLine).toHaveCount(1);
    await expect(list).toBeInViewport();
    await expect
        .poll(async () => list.evaluate((el, line) => {
            const top = el.getBoundingClientRect().top;
            const reach = top - line.getBoundingClientRect().top;
            if (top < -2) return `scrolled past: ${top} px`;
            return top <= reach ? 'first in the window' : `too far down: ${top} px of ${reach}`;
        }, await requiredLine.elementHandle()))
        .toBe('first in the window');
}

module.exports = {expectFirstInWindow};
