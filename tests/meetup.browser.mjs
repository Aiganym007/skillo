// Local simulated Supabase browser integration test, no external requests.
import assert from 'node:assert/strict';
import { stub } from './fixtures/supabase-browser.mjs';
const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = 'http://127.0.0.1:5197';

async function check(engine, mobile) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 850 }, isMobile: mobile, hasTouch: mobile });
    page.setDefaultTimeout(10000);
    page.setDefaultNavigationTimeout(30000);
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.abort();
      if (url.pathname === '/src/lib/supabase.ts') return route.fulfill({ contentType: 'application/javascript', body: stub });
      return route.continue();
    });
    page.on('dialog', dialog => dialog.accept());
    await page.goto(base + '/meetups');
    await page.getByText('No meetups found').waitFor();
    await page.getByRole('button', { name: 'Create meetup', exact: true }).click();
    let modal = page.getByRole('dialog');
    await page.keyboard.press('Tab');
    assert.ok(await modal.evaluate(el=>el.contains(document.activeElement)));
    await modal.getByLabel('Meetup name').fill('Python clinic');
    await modal.getByLabel('Skill or topic').fill('Python');
    await modal.getByLabel('Description').fill('Learn loops together');
    const local = await page.evaluate(() => {
      const date = new Date(Date.now()+86400000);
      const pad = n => String(n).padStart(2,'0');
      return { date: date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate()), time:'15:30' };
    });
    await modal.getByLabel('Date', {exact:true}).fill(local.date);
    await modal.getByLabel('Time', {exact:true}).fill(local.time);
    await modal.getByLabel('Capacity').fill('2');
    await modal.getByLabel('Format', {exact:true}).selectOption('online');
    await modal.getByLabel('Meeting link (HTTPS)').fill('http://meet.example.com/private');
    await modal.locator('button[type=submit]').click();
    await modal.getByText('Enter a valid HTTPS meeting link.').waitFor();
    await modal.getByLabel('Meeting link (HTTPS)').fill('https://meet.example.com/private');
    await modal.locator('button[type=submit]').click();
    await modal.getByText('https://meet.example.com/private', {exact:true}).waitFor();
    await modal.getByText('1/2 attending').waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name:'My Organized Meetups',exact:true }).waitFor();
    await page.locator('article').getByText('Python clinic').waitFor();
    let card = page.locator('article').filter({hasText:'Python clinic'});
    const meetupId = await page.evaluate(() => JSON.parse(localStorage.meetupRows)[0].id);
    await page.goto(base+'/dashboard');
    await page.getByText('Python clinic').waitFor();
    await page.goto(base+'/profile');
    await page.getByText(/Organized meetups · 1/).waitFor();

    // Switch to a different authenticated fixture account while retaining database rows.
    await page.evaluate(() => localStorage.meetupViewer='b');
    await page.goto(base+'/meetups');
    await card.getByText('Python clinic').waitFor();
    await card.getByRole('button',{name:'View details'}).click();
    modal = page.getByRole('dialog');
    await modal.getByText(/Meeting link, location and participant list/).waitFor();
    assert.equal(await modal.getByText('https://meet.example.com/private',{exact:true}).count(),0);
    await modal.getByRole('button',{name:'Join Meetup',exact:true}).click();
    await modal.getByText('https://meet.example.com/private',{exact:true}).waitFor();
    await modal.getByText('2/2 attending').waitFor();
    await modal.getByText('Dana Test',{exact:true}).waitFor();
    await page.reload();
    await modal.getByText('https://meet.example.com/private',{exact:true}).waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'My Joined Meetups',exact:true}).click();
    await card.getByText('Python clinic').waitFor();
    await page.goto(base+'/profile');
    await page.getByText(/Joined meetups · 1/).waitFor();
    await page.getByRole('button',{name:'Account menu'}).click();
    await page.getByRole('button',{name:'Sign Out'}).click();
    await page.waitForURL('**/login');
    await page.locator('#email').fill('test@example.invalid');
    await page.locator('#password').fill('test-password');
    await page.locator('form button[type=submit]').click();
    await page.waitForURL('**/dashboard');
    await page.getByText('Python clinic').waitFor();

    // Organizer edits the existing event, including a private location.
    await page.evaluate(() => localStorage.meetupViewer='me-test');
    await page.goto(base+'/meetups');
    await card.getByRole('button',{name:'Edit Meetup'}).click();
    await modal.getByLabel('Description').fill('Updated loops workshop');
    await modal.getByLabel('Format',{exact:true}).selectOption('in_person');
    await modal.getByLabel('Location',{exact:true}).fill('Private room 123');
    await modal.locator('button[type=submit]').click();
    await modal.getByText('Private room 123',{exact:true}).waitFor();
    await page.keyboard.press('Escape');

    await page.evaluate(() => localStorage.meetupViewer='b');
    await page.goto(base+'/meetups');
    await card.getByText('Updated loops workshop').waitFor();
    await page.getByRole('button',{name:'Notifications'}).click();
    await page.getByText('Meetup updated: Python clinic',{exact:true}).click();
    await modal.getByText('Private room 123',{exact:true}).waitFor();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.meetupNotices)[0].read_at!==null),true);
    await modal.getByRole('button',{name:'Leave Meetup'}).click();
    await modal.getByRole('button',{name:'Join Meetup'}).waitFor();
    assert.equal(await modal.getByText('Private room 123',{exact:true}).count(),0);
    await modal.getByRole('button',{name:'Join Meetup'}).click();
    await modal.getByText('Private room 123',{exact:true}).waitFor();
    await page.keyboard.press('Escape');

    await page.evaluate(() => localStorage.meetupViewer='me-test');
    await page.goto(base+'/meetups');
    await card.getByRole('button',{name:'Cancel Meetup'}).click();
    await page.getByText('Meetup cancelled.',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Past or Cancelled'}).click();
    await card.getByText('Cancelled',{exact:true}).first().waitFor();
    await page.evaluate(() => localStorage.meetupViewer='b');
    await page.goto(base+'/meetups?meetup='+meetupId);
    await modal.getByText('Cancelled',{exact:true}).first().waitFor();
    assert.equal(await modal.getByText('Private room 123',{exact:true}).count(),0);
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'Past or Cancelled'}).click();
    await card.waitFor();
    await page.getByRole('textbox',{name:'Title, topic, description or organizer'}).fill('not found');
    await page.getByText('No meetups found').waitFor();
    await page.getByRole('button',{name:'Clear filters'}).click();
    await card.waitFor();
    await page.getByRole('checkbox',{name:'Upcoming only'}).check();
    await page.getByText('No meetups found').waitFor();
    await page.getByRole('checkbox',{name:'Upcoming only'}).uncheck();
    await card.waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.evaluate(()=>localStorage.meetupsMode='error');
    await page.getByRole('button',{name:'Refresh',exact:true}).click();
    await page.getByText('Could not load meetups. Try again.').waitFor();
    await page.evaluate(()=>localStorage.removeItem('meetupsMode'));
    await page.getByRole('button',{name:'Try again'}).click();
    await card.waitFor();
    for (const [label, status] of [['Русский', 'Отменена'], ['Қазақша', 'Тоқтатылды'], ['English', 'Cancelled']]) {
      await page.goto(base+'/settings');
      await page.getByRole('button',{name:label,exact:true}).click();
      await page.goto(base+'/meetups?meetup='+meetupId);
      await modal.getByText(status,{exact:true}).first().waitFor();
      await modal.getByText('Python clinic',{exact:true}).first().waitFor();
      assert.equal(await modal.getByText('Private room 123',{exact:true}).count(),0);
    }
    console.log('PASS meetup', engine.name(), mobile?'mobile':'desktop');
  } finally { await browser.close(); }
}
try {
  for (const engine of process.env.BROWSER_ENGINE === 'webkit' ? [webkit] : [chromium]) {
    for (const mobile of [false,true]) await check(engine,mobile);
  }
} catch (error) { console.error(error.message); process.exitCode=1; }
