/**
 * @file lib/pkp/playwright/support/menus.js
 *
 * Closing an open ui-library "More Actions" menu (`DropdownActions`)
 * without choosing an item.
 *
 * On `stable-3_5_0` `DropdownActions` is a headlessui 1.7 `Menu`: its
 * content, `[role="menu"]` with an `id` that starts `headlessui-menu-items`,
 * renders inline beside its button, only while open. Focus reaches it two
 * animation frames after the button's click and only the menu element
 * handles Escape; an Escape sent through `page.keyboard` in that window
 * closes the enclosing dialog instead (patterns.md locator pitfall 7).
 * `locator.press()` on the menu is the way to close it: it focuses the menu
 * first, and a menu that is not open fails the press instead of sending a
 * stray Escape to the page.
 */
const {expect} = require('@playwright/test');

/** The open "More Actions" menu (headlessui `MenuItems`, `role="menu"`). */
function openMenu(page) {
    return page.locator('[role="menu"][id^="headlessui-menu-items"]');
}

/**
 * Close the open "More Actions" menu without choosing, and wait until it
 * is gone. Never `page.keyboard.press('Escape')` for this.
 *
 * @param {import('@playwright/test').Page} page
 */
async function closeMenu(page) {
    const menu = openMenu(page);
    await menu.press('Escape');
    await expect(menu).toHaveCount(0, {timeout: 30_000});
}

module.exports = {closeMenu, openMenu};
