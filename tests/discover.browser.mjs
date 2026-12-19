// Run against localhost Vite with Playwright installed outside this project.
// The Supabase module is intercepted; all external network requests are blocked.
import assert from 'node:assert/strict';
const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = 'http://127.0.0.1:5197';
const stub = `
const fixture = { id:'me-test', full_name:'Viewer', university:'Kazakh-British Technical University',
  degree_level:'bachelor', academic_major:'Computer Science', study_year:2, setup_complete:true,
  profile_revision:1, available_days:['Mon','Fri'], meeting_format:'both',
  profile_tags:[{kind:'teach',label:'Python',position:1},{kind:'learn',label:'English',position:1},{kind:'interest',label:'Chess',position:1}] };
const getProfile = () => JSON.parse(localStorage.profile || 'null') || fixture;
const session = () => localStorage.signedOut === 'yes' ? null : {user:{id:'me-test',user_metadata:{}}};
let listener;
const signIn = () => { localStorage.removeItem('signedOut'); listener('SIGNED_IN',session()); return {data:{session:session()}}; };
const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==';
const rows = [
  {...fixture, id:'b',full_name:'Dana Test',skills_to_teach:['English'],skills_to_learn:['Python'],interests:['Chess'],avatar_path:'b/abc.png',bio:'Real candidate biography'},
  {...fixture, id:'a',full_name:'Aruzhan Test',university:'Nazarbayev University',academic_major:'Law',skills_to_teach:['Law'],skills_to_learn:[],interests:[],available_days:['Wed'],meeting_format:'in_person'},
  {...fixture,id:'me-test',full_name:'Excluded viewer'},
].sort((a,b)=>a.id.localeCompare(b.id));
export const supabase = {
  auth:{
    onAuthStateChange(cb){listener=cb;cb('INITIAL_SESSION',session());return {data:{subscription:{unsubscribe(){}}}}},
    async signInWithPassword(){return signIn()},
    async signUp(args){localStorage.profile=JSON.stringify({...fixture,full_name:args.options.data.full_name,setup_complete:false,university:'',degree_level:null,academic_major:null});return signIn()},
    async signOut(){localStorage.signedOut='yes';listener('SIGNED_OUT',null);return {error:null}}
  },
  from(){return {select(){return this},eq(){return this},abortSignal(){return this},single(){return {data:getProfile()}}}},
  storage:{from(){return {
    async createSignedUrls(paths){return {data:paths.map(path=>({path,signedUrl:image}))}},
    async download(){return {data:await(await fetch(image)).blob()}},
    async upload(path){localStorage.uploaded=path;return {}},
    async remove(paths){localStorage.removed=paths[0];return {}}
  }}},
  rpc(name,v){
    if(name==='list_friendships')return {async abortSignal(){
      if(localStorage.friendsMode==='error')return {error:{message:'test error'}};
      const relationships=JSON.parse(localStorage.relationships||'[]');
      return {data:v.p_after?[]:relationships.map(row=>{
        const peer=rows.find(p=>p.id===row.peer_id);
        return {...peer,...row};
      })};
    }};
    if(name==='change_friendship'){
      const relationships=JSON.parse(localStorage.relationships||'[]');
      const row=relationships.find(r=>r.relationship_id===v.p_relationship_id);
      if(v.p_action==='send'){
        if(relationships.some(r=>r.peer_id===v.p_target))return Promise.resolve({error:{message:'duplicate'}});
        relationships.push({relationship_id:crypto.randomUUID(),peer_id:v.p_target,status:'pending',direction:'outgoing',created_at:new Date().toISOString()});
      }else if(v.p_action==='accept' && row?.direction==='incoming')row.status='accepted';
      else if(['cancel','decline','remove'].includes(v.p_action)&&row)relationships.splice(relationships.indexOf(row),1);
      else return Promise.resolve({error:{message:'unavailable'}});
      localStorage.relationships=JSON.stringify(relationships);
      return Promise.resolve({error:null});
    }
    if(name==='discover_students')return {async abortSignal(){
      window.discoveryCalls=(window.discoveryCalls||0)+1;
      await new Promise(resolve=>setTimeout(resolve,180));
      if(localStorage.discoveryMode==='error')return {error:{message:'test error'}};
      if(localStorage.discoveryMode==='empty'||v.p_after)return {data:[]};
      return {data:rows};
    }};
    if(name==='save_skillo_profile_v2'){
      const profile={...getProfile(),full_name:v.p_name,university:v.p_university,degree_level:v.p_degree_level,academic_major:v.p_major,
        study_year:v.p_year,bio:v.p_bio,avatar_url:v.p_avatar,setup_complete:true,profile_revision:getProfile().profile_revision+1,
        available_days:v.p_days,meeting_format:v.p_format};
      localStorage.profile=JSON.stringify(profile);
      return Promise.resolve({data:profile.profile_revision});
    }
    throw Error('Unexpected RPC');
  }
};
`;

async function check(engine, mobile) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 850 }, isMobile: mobile, hasTouch: mobile });
    page.setDefaultTimeout(7000);
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.abort();
      if (url.pathname === '/src/lib/supabase.ts') return route.fulfill({ contentType: 'application/javascript', body: stub });
      return route.continue();
    });
    await page.goto(base + '/discover');
    await page.getByText('Finding students…').waitFor();
    await page.getByText('Students found: 2').waitFor();
    const cards = page.locator('article');
    assert.equal(await cards.count(), 2);
    assert.match(await cards.first().innerText(), /Dana Test.*100%/s);
    assert.equal(await page.getByText('Excluded viewer').count(), 0);
    const calls = await page.evaluate(() => window.discoveryCalls);
    const search = page.getByRole('textbox', { name: /^Search name/ });
    for (const query of ['КБТУ', 'ҚБТУ', 'Dana', 'English', 'Компьютерные науки']) {
      await search.fill(query);
      await page.getByText('Students found: 1').waitFor();
      assert.match(await cards.first().innerText(), /Dana Test/);
    }
    await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
    await page.getByRole('button', { name: 'Filters', exact: true }).click();
    await page.getByRole('textbox', { name: 'University', exact: true }).fill('KBTU');
    await page.getByRole('textbox', { name: 'Skills to teach', exact: true }).fill('English');
    await page.getByText('Students found: 1').waitFor();
    await page.getByRole('textbox', { name: 'Skills to learn', exact: true }).fill('Java');
    await page.getByText('No students match these filters').waitFor();
    await page.getByRole('button', { name: 'Clear filters', exact: true }).first().click();
    await page.getByRole('combobox', { name: 'Sort by' }).click();
    await page.getByRole('option', { name: 'Name A–Z' }).click();
    assert.match(await cards.first().innerText(), /Aruzhan Test/);
    await cards.last().getByRole('button', { name: 'View profile' }).click();
    await page.getByRole('dialog').getByText('Real candidate biography').waitFor();
    await page.getByRole('dialog').getByText(/100%.*Match breakdown/).waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog').count(), 0);
    const localeCases = [
      ['ru', 'Русский', 'Найдено студентов: 2'],
      ['kk', 'Қазақша', 'Табылған студенттер: 2'],
      ['en', 'English', 'Students found: 2'],
    ];
    for (const [lang, label, count] of localeCases) {
      if (mobile) {
        await page.goto(base + '/settings');
        await page.getByRole('button', { name: label, exact: true }).click();
        await page.goto(base + '/discover');
      } else {
        await page.getByRole('button', { name: new RegExp('^' + lang + '$', 'i') }).first().click();
      }
      await page.getByText(count).waitFor();
      assert.equal(await cards.count(), 2);
    }
    if (!mobile) assert.equal(await page.evaluate(() => window.discoveryCalls), calls);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

    await page.evaluate(() => localStorage.discoveryMode = 'empty');
    await page.getByRole('button', { name: 'Refresh' }).click();
    await page.getByText('No other students yet').waitFor();
    await page.evaluate(() => localStorage.discoveryMode = 'error');
    await page.getByRole('button', { name: 'Refresh' }).click();
    await page.getByText('Could not load students. Please try again.').waitFor();
    await page.evaluate(() => localStorage.removeItem('discoveryMode'));
    await page.getByRole('button', { name: 'Try again' }).click();
    await page.getByText('Students found: 2').waitFor();

    // Exercise shared friendship state across actual SPA routes and a peer modal.
    await page.evaluate(() => window.navigationMarker = true);
    const dana = cards.filter({ hasText: 'Dana Test' });
    await dana.getByRole('button', { name: 'Add Friend', exact: true }).click();
    await dana.getByText('Request Sent').waitFor();
    await dana.getByRole('button', { name: 'View profile' }).click();
    await page.getByRole('dialog').getByText('Request Sent').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('a[href="/friends"]:visible').first().click();
    await page.getByText('Dana Test').waitFor();
    await page.getByRole('button', { name: 'Cancel request' }).click();
    await page.getByText('No pending requests right now.').waitFor();
    await page.locator('a[href="/discover"]:visible').first().click();
    await dana.getByRole('button', { name: 'Add Friend' }).waitFor();
    assert.equal(await page.evaluate(() => window.navigationMarker), true);
    // Simulate a request arriving from another signed-in account and a focus refresh.
    await page.evaluate(() => {
      localStorage.relationships=JSON.stringify([{relationship_id:'incoming-1',peer_id:'b',status:'pending',direction:'incoming',created_at:new Date().toISOString()}]);
      window.dispatchEvent(new Event('focus'));
    });
    await dana.getByRole('button', { name: 'Accept' }).click();
    await dana.getByRole('button', { name: 'Remove friend' }).waitFor();
    await page.locator('a[href="/friends"]:visible').first().click();
    await page.getByText('All friends (1)').waitFor();
    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('button', { name: 'My Profile', exact: true }).click();
    await page.getByText('1 connections').waitFor();
    await page.reload();
    await page.getByText('1 connections').waitFor();
    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await page.waitForURL('**/login');
    await page.locator('#email').fill('test@example.invalid');
    await page.locator('#password').fill('test-password');
    await page.locator('form button[type=submit]').click();
    await page.waitForURL('**/dashboard');
    await page.getByText('Dana', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('button', { name: 'My Profile', exact: true }).click();
    await page.getByText('1 connections').waitFor();
    await page.locator('a[href="/friends"]:visible').first().click();
    await page.getByRole('button', { name: 'Remove friend' }).click();
    await page.getByText('All friends (0)').waitFor();
    await page.evaluate(() => {
      localStorage.relationships=JSON.stringify([{relationship_id:'incoming-2',peer_id:'a',status:'pending',direction:'incoming',created_at:new Date().toISOString()}]);
      window.dispatchEvent(new Event('focus'));
    });
    await page.getByRole('button', { name: 'Decline' }).click();
    await page.getByText('No pending requests right now.').waitFor();
    await page.evaluate(() => localStorage.friendsMode='error');
    await page.getByRole('button', { name: 'Refresh' }).click();
    await page.getByText('Could not load friends. Try again.').waitFor();
    await page.evaluate(() => localStorage.removeItem('friendsMode'));
    await page.getByRole('button', { name: 'Try again' }).click();
    await page.getByText('All friends (0)').waitFor();
    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('button', { name: 'My Profile', exact: true }).click();
    await page.getByText('0 connections').waitFor();

    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await page.waitForURL('**/login');
    await page.goto(base + '/register');
    await page.locator('#name').fill('New Viewer');
    await page.locator('#email').fill('test@example.invalid');
    await page.locator('#password').fill('test-password');
    await page.locator('form button[type=submit]').click();
    await page.waitForURL('**/setup');
    await page.getByRole('combobox', { name: 'University' }).fill('КБТУ');
    await page.getByRole('option', { name: /Kazakh-British/ }).click();
    await page.getByRole('combobox', { name: 'Degree level' }).click();
    await page.getByRole('option', { name: 'Bachelor’s degree' }).click();
    await page.getByRole('combobox', { name: 'Academic major' }).fill('Computer Science');
    await page.getByRole('option', { name: /Computer Science/ }).click();
    await page.locator('form button[type=submit]').click();
    await page.waitForURL('**/dashboard');
    await page.goto(base + '/profile');
    await page.getByText(/Bachelor.*Computer Science/).waitFor();
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await page.locator('#su-bio').fill('Saved biography');
    // A valid 1x1 PNG exercises the real file input, validation and simulated upload.
    await page.locator('#setup-photo').setInputFiles({ name: 'avatar.png', mimeType: 'image/png',
      buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==', 'base64') });
    await page.getByRole('button', { name: 'Remove photo' }).waitFor();
    await page.locator('form button[type=submit]').click();
    await page.getByText('Profile updated').waitFor();
    await page.reload();
    await page.getByText('Saved biography').waitFor();
    assert.ok(await page.evaluate(() => JSON.parse(localStorage.profile).avatar_url));
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await page.getByRole('button', { name: 'Remove photo' }).click();
    await page.locator('form button[type=submit]').click();
    await page.getByText('Profile updated').waitFor();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.profile).avatar_url), null);
    assert.ok(await page.evaluate(() => localStorage.removed));
    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await page.waitForURL('**/login');
    await page.locator('#email').fill('test@example.invalid');
    await page.locator('#password').fill('test-password');
    await page.locator('form button[type=submit]').click();
    await page.waitForURL('**/dashboard');
    await page.goto(base + '/discover');
    await page.getByText('Students found: 2').waitFor();
    console.log('PASS', engine.name(), mobile ? 'mobile' : 'desktop');
  } finally {
    await browser.close();
  }
}
try {
  for (const engine of process.env.BROWSER_ENGINE === 'webkit' ? [webkit] : [chromium]) {
    for (const mobile of [false, true]) await check(engine, mobile);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
