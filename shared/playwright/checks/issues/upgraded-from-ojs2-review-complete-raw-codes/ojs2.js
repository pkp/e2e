// Steps 1 and 2 of docs/issues/pkp-lib-13211-upgraded-from-ojs2-review-complete-raw-codes.md, on the OJS 2.4.8-5
// install old.sh serves: the administrator makes a journal and its manager makes an editor, a reviewer and an author.
//   node <this file> <base URL> <folder for the pictures>        (run by old.sh)
const fs = require('fs');
const path = require('path');
const {chromium} = require('@playwright/test');

const [base, out] = process.argv.slice(2);
const P = 'lr0101d';
const USERS = [
    {username: 'lr0101deditor', first: 'Edith', last: 'Editor', role: 'Editor'},
    {username: 'lr0101dreviewer', first: 'Rita', last: 'Reviewer', role: 'Reviewer'},
    {username: 'lr0101dauthor', first: 'Arthur', last: 'Author', role: 'Author'},
];

(async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    page.on('dialog', (d) => d.accept());
    const shot = (n) => page.screenshot({path: path.join(out, `${n}.png`), fullPage: true});
    fs.mkdirSync(out, {recursive: true});
    await page.goto(`${base}/index.php/index/login`);
    await page.fill('#loginUsername', 'admin');
    await page.fill('#loginPassword', 'admin');
    await page.locator('#signinForm input[type=submit]').click();
    await page.goto(`${base}/index.php/index/admin/createJournal`);
    await page.fill('#title', 'Journal of lr0101d');
    await page.fill('#journalPath', P);
    await page.click('#saveJournal');
    await page.waitForLoadState();
    await page.goto(`${base}/index.php/${P}/manager/setup/1`); // "Setup" step 1: the contacts a later upgrade asks for
    await page.fill('#initials', 'JL');
    for (const who of ['contact', 'support']) {
        await page.fill(`#${who}Name`, 'Carla Contact');
        await page.fill(`#${who}Email`, 'lr0101dcontact@mailinator.com');
    }
    await page.locator('#setupForm input[type=submit]').last().click();
    await page.waitForLoadState();
    console.log('setup', page.url());
    for (const u of USERS) {
        await page.goto(`${base}/index.php/${P}/manager/createUser`);
        await page.locator('#enrollAs').selectOption({label: u.role});
        await page.fill('#firstName', u.first);
        await page.fill('#lastName', u.last);
        await page.fill('#username', u.username);
        for (const box of ['#generatePassword', '#mustChangePassword', '#sendNotify']) if (await page.locator(box).count()) await page.uncheck(box);
        await page.fill('#password', u.username);
        await page.fill('#password2', u.username);
        await page.fill('#email', `${u.username}@mailinator.com`);
        
        await page.locator('#userForm input[type=submit], #userForm .defaultButton').last().click();
        await page.waitForLoadState();
        await shot(`user-${u.role}`);
        console.log(u.username, page.url(), (await page.title()));
    }
    await page.goto(`${base}/index.php/${P}/manager/editEmail/REVIEW_COMPLETE`);
    await shot('review-complete-248');
    console.log('REVIEW_COMPLETE on 2.4.8:', JSON.stringify(await page.locator('textarea').first().inputValue()));
    await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
