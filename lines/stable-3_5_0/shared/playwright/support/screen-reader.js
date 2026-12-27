// @ts-check
/**
 * @file lines/stable-3_5_0/shared/playwright/support/screen-reader.js
 *
 * An element a reader-facing page draws for a screen reader alone
 * (`.pkp_screen_reader`): it is in the page and keeps its full size, clipped
 * away by `clip: rect(1px, 1px, 1px, 1px)`, so `toBeVisible()` and its box
 * both pass on it while nobody sees it. The back office shrinks such a part
 * to a pixel instead; this is not for it.
 */
const {expect} = require('@playwright/test');

/**
 * Assert that the element is there and drawn for a screen reader alone, read
 * once the page's stylesheets are in (patterns.md parallel lesson 16).
 *
 * @param {import('@playwright/test').Locator} locator
 */
async function expectScreenReaderOnly(locator) {
    await expect(locator).toHaveCount(1, {timeout: 30_000});
    await locator.page().waitForLoadState('load');
    await expect
        .poll(
            () =>
                locator.evaluate((el) => {
                    const style = getComputedStyle(el);
                    return style.position === 'absolute' && style.clip === 'rect(1px, 1px, 1px, 1px)';
                }),
            {message: 'drawn for a screen reader alone', timeout: 30_000}
        )
        .toBe(true);
}

module.exports = {expectScreenReaderOnly};
