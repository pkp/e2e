/**
 * @file shared/playwright/support/vue-tabs.js
 *
 * A back-office tab (ui-library `Tabs.vue` with `track-history`) that has
 * finished opening, address included.
 *
 * A press on such a tab selects it at once and writes its id into the
 * address 100 ms later (`updateUrl()`, a debounced `history.pushState`). A
 * link that opens a tab by its address ("enable announcements",
 * `#announcements/announcement-settings`) only changes the hash; the page
 * opens the tab when `hashchange` arrives, from the address as it reads then
 * (`Page.vue` `openUrlHash()`). When the earlier press's write falls between
 * the two, the page reads the earlier tab back and the link opens nothing,
 * for good (U12 S6: red in 6 of 6 with the write placed there). A person
 * cannot press the two within 100 ms; a test does.
 *
 * So a page object whose tab press may be followed by such a link returns
 * after `tabAddressWritten(page, tabId)`, not on `aria-selected` alone.
 */

const {expect} = require('@playwright/test');

/**
 * Wait until the address names the tab just pressed.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} tabId the tab's id, without "-button"
 */
async function tabAddressWritten(page, tabId) {
    await expect(page, `the address names the tab "${tabId}"`).toHaveURL((url) => url.hash.slice(1).split('/').pop() === tabId);
}

module.exports = {tabAddressWritten};
