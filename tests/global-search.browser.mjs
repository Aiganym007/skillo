// React integration tests with intercepted Supabase RPC responses; no hosted requests.
import assert from 'node:assert/strict';
import { stub } from './fixtures/supabase-browser.mjs';
const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base='http://127.0.0.1:5197';

async function check(engine,mobile) {
  const browser=await engine.launch();
  try {
    const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!==base)return route.abort();
      if(url.pathname==='/src/lib/supabase.ts')return route.fulfill({contentType:'application/javascript',body:stub});
      return route.continue();
    });
    const page=await context.newPage();
    page.setDefaultTimeout(12000);page.setDefaultNavigationTimeout(30000);
    page.on('dialog',dialog=>dialog.accept());
    await page.addInitScript(()=>{
      sessionStorage.chatViewer='me-test';
      if(localStorage.searchSeeded)return;
      localStorage.searchSeeded='yes';
      localStorage.meetupRows=JSON.stringify([{id:'meet-1',title:'Python clinic',topic:'Python',description:'Learn loops together',category:'Tech',starts_at:new Date(Date.now()+86400000).toISOString(),duration_minutes:60,meeting_format:'online',meeting_link:'https://example.invalid/private-link',capacity:3,cancelled_at:null,revision:0,participant_version:0,organizer_id:'b',organizer_name:'Dana Test',organizer_avatar_path:'b/abc.png',members:['b']}]);
      localStorage.searchExtra=JSON.stringify(Array.from({length:25},(_,i)=>({id:'extra-'+String(i).padStart(2,'0'),full_name:'Student Cohort '+String(i).padStart(2,'0'),university:'Nazarbayev University',degree_level:'bachelor',academic_major:'Law',setup_complete:true,skills_to_teach:['Cohort Skill'],skills_to_learn:[],interests:[],meeting_format:'online',available_days:['Mon']})));
    });
    const openBar=async (target=page)=>{
      const input=target.getByRole('combobox',{name:'Search',exact:true});
      if(mobile&&!await input.isVisible())await target.getByRole('button',{name:'Open search',exact:true}).click();
      await input.click();return input;
    };
    const queryPage=async value=>{
      const search=page.getByRole('textbox',{name:'Search students, skills, meetups...',exact:true});
      await search.fill(value);await search.press('Enter');
    };
    await page.goto(base+'/dashboard');
    if(!mobile){await page.keyboard.press('Control+k');await page.getByRole('combobox',{name:'Search',exact:true}).waitFor();}
    const input=await openBar();
    assert.equal(await page.evaluate(()=>window.searchCalls||0),0);
    await input.fill('D');await input.fill('Da');await input.fill('Dana');
    assert.equal(await page.evaluate(()=>window.searchCalls||0),0);
    await page.waitForFunction(()=>window.searchCalls>=3);
    await input.fill('Aruzhan');
    await page.getByRole('option',{name:/Aruzhan Test/}).waitFor();
    await page.waitForTimeout(400);
    assert.equal(await page.getByRole('option',{name:/Dana Test/}).count(),0);
    await input.fill('Dana');
    await page.getByRole('option',{name:/Dana Test/}).waitFor();
    await input.press('ArrowDown');await input.press('Enter');
    await page.getByRole('dialog').getByText('Real candidate biography').waitFor();
    await page.getByRole('dialog').getByRole('button',{name:'Add Friend',exact:true}).click();
    await page.getByRole('dialog').getByText('Request Sent').waitFor();
    await page.getByRole('dialog').getByRole('button',{name:'Message',exact:true}).click();
    await page.waitForURL('**/messages?chat=*');
    await page.getByRole('textbox',{name:'Type a message...'}).waitFor();
    // Search remains available while composing a message.
    const fromChat=await openBar();await fromChat.fill('Python');await fromChat.press('Enter');
    await page.waitForURL('**/search?q=Python');
    await page.getByRole('tab',{name:/Meetups/}).click();
    const meetup=page.locator('article').filter({hasText:'Python clinic'});
    await meetup.getByRole('button',{name:'View details'}).click();
    const modal=page.getByRole('dialog');
    await modal.getByText('1/3 attending').waitFor();
    assert.equal(await modal.getByText('https://example.invalid/private-link',{exact:true}).count(),0);
    await modal.getByRole('button',{name:'Join Meetup',exact:true}).click();
    await modal.getByText('2/3 attending').waitFor();
    await modal.getByText('https://example.invalid/private-link',{exact:true}).waitFor();
    await modal.getByRole('button',{name:'Leave Meetup',exact:true}).click();
    await modal.getByText('1/3 attending').waitFor();
    await page.keyboard.press('Escape');
    await queryPage('English');
    await page.getByRole('tab',{name:/Skills/}).click();
    await page.getByRole('button',{name:'Explore skill'}).click();
    await page.getByText('Students and meetups for English').waitFor();
    await page.getByRole('combobox',{name:'Skill role'}).selectOption('teach');
    await page.locator('article').filter({hasText:'Dana Test'}).waitFor();
    await page.getByRole('combobox',{name:'Skill role'}).selectOption('learn');
    await page.getByText('No matching results',{exact:true}).waitFor();
    await queryPage('Cohort');
    await page.getByRole('tab',{name:/Students/}).click();
    await page.getByText('25 results',{exact:true}).waitFor();
    assert.equal(await page.locator('article').count(),20);
    await page.getByRole('button',{name:'Next',exact:true}).click();
    await page.getByText('Page 2').waitFor();
    assert.equal(await page.locator('article').count(),5);
    await page.getByText('Filters · Students').click();
    await page.getByRole('textbox',{name:'University',exact:true}).fill('KBTU');
    await page.getByText('No matching results',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Clear filters',exact:true}).click();
    await page.getByText('25 results',{exact:true}).waitFor();
    assert.equal(await page.locator('article').count(),20);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.evaluate(()=>localStorage.searchMode='error');await queryPage('network');
    await page.getByText('Could not load search results. Please try again.').waitFor();
    await page.evaluate(()=>localStorage.searchMode='empty');await page.getByRole('button',{name:'Try again'}).click();
    await page.getByText('No matching results',{exact:true}).waitFor();
    await page.evaluate(()=>delete localStorage.searchMode);
    for(const [locale,heading] of [['ru','Результаты поиска'],['kk','Іздеу нәтижелері'],['en','Search results']]){
      await page.evaluate(value=>localStorage.setItem('skillo-language',value),locale);
      await page.reload();await page.getByRole('heading',{name:heading,exact:true}).waitFor();
    }
    // Recent searches survive navigation, but are scoped to each account.
    const recentInput=await openBar();await page.getByRole('button',{name:'Clear search',exact:true}).first().click();
    await page.getByText('Recent searches',{exact:true}).waitFor();
    assert.ok(await page.getByRole('option',{name:'Cohort',exact:true}).count());
    await recentInput.press('Escape');
    const other=await context.newPage();await other.addInitScript(()=>{sessionStorage.chatViewer='b';});
    await other.goto(base+'/dashboard');await openBar(other);
    assert.equal(await other.getByText('Recent searches',{exact:true}).count(),0);
    await other.close();
    await openBar();await page.getByRole('button',{name:'Clear history'}).click();
    assert.equal(await page.getByText('Recent searches',{exact:true}).count(),0);
    console.log('PASS global search',engine.name(),mobile?'mobile':'desktop');
  } finally {await browser.close();}
}
try {
  for(const engine of process.env.BROWSER_ENGINE==='webkit'?[webkit]:[chromium])for(const mobile of [false,true])await check(engine,mobile);
} catch(error) {console.error(error);process.exitCode=1;}
