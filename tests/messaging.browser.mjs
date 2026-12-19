// Two tabs simulate two authenticated accounts and Realtime change signals.
// Uses the real React UI, with all hosted requests blocked.
import assert from 'node:assert/strict';
import { stub } from './fixtures/supabase-browser.mjs';
const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base='http://127.0.0.1:5197';
const nav=page=>page.locator('nav a[href="/messages"]:visible').first();
const composer=page=>page.getByRole('textbox',{name:'Type a message...'});
const bubble=(page,text)=>page.locator('div[id^="message-"]').filter({has:page.locator('p').filter({hasText:text})});
async function check(engine,mobile){
  const browser=await engine.launch();
  try {
    const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!==base)return route.abort();
      if(url.pathname==='/src/lib/supabase.ts')return route.fulfill({contentType:'application/javascript',body:stub});
      return route.continue();
    });
    const a=await context.newPage(),b=await context.newPage();
    for(const [page,id] of [[a,'me-test'],[b,'b']]){
      page.setDefaultTimeout(12000);
      page.setDefaultNavigationTimeout(30000);
      await page.addInitScript(value=>{try{sessionStorage.chatViewer=value}catch{}},id);
      page.on('dialog',dialog=>dialog.accept());
    }
    await a.goto(base+'/discover');await b.goto(base+'/dashboard');
    const dana=a.locator('article').filter({hasText:'Dana Test'});
    await dana.getByRole('button',{name:'Add Friend',exact:true}).click();
    await dana.getByText('Request Sent').waitFor();
    await dana.getByRole('button',{name:'View profile'}).click();
    await a.getByRole('dialog').getByRole('button',{name:'Message',exact:true}).click();
    await composer(a).fill('Hello intro 🌟');
    await composer(a).press('Enter');
    await bubble(a,'Hello intro').waitFor();
    await a.getByText(/Waiting for friendship acceptance/).waitFor();
    assert.equal(await composer(a).isDisabled(),true);
    // B is on Dashboard, so real-mode unread comes from the account subscription.
    await nav(b).getByLabel('1 unread messages').waitFor();
    await b.getByRole('button',{name:'Notifications'}).click();
    await b.getByText('Viewer · 1 unread messages',{exact:true}).click();
    await b.bringToFront();
    await bubble(b,'Hello intro').waitFor();
    await b.getByText('Message Requests',{exact:true}).waitFor({state:mobile?'hidden':'visible'});
    await b.getByRole('button',{name:'Accept',exact:true}).click();
    await composer(b).waitFor({state:'visible'});
    await b.waitForFunction(()=>!document.querySelector('textarea[aria-label="Type a message..."]').disabled);
    await a.waitForFunction(()=>!document.querySelector('textarea[aria-label="Type a message..."]').disabled);
    // Read by B in the active tab, then sender receives persisted receipt.
    await bubble(a,'Hello intro').getByLabel('Read',{exact:true}).waitFor();
    assert.equal(await nav(b).getByLabel('1 unread messages').count(),0);
    // Typing is a transient private-channel signal.
    await composer(a).fill('Typing preview');
    await b.getByText('Typing…',{exact:true}).first().waitFor();
    await b.getByText('Typing…',{exact:true}).first().waitFor({state:'hidden'});
    await composer(a).fill('Python workshop');
    await composer(a).press('Shift+Enter');
    await composer(a).press('End');
    await composer(a).type('Second line');
    await composer(a).press('Enter');
    await bubble(b,'Python workshop').waitFor();
    assert.match(await bubble(b,'Python workshop').innerText(),/Second line/);
    await bubble(b,'Python workshop').getByRole('button',{name:'Reply',exact:true}).click();
    await composer(b).fill('My reply');
    await composer(b).press('Enter');
    await bubble(a,'My reply').waitFor();
    assert.match(await bubble(a,'My reply').innerText(),/Python workshop/);
    await bubble(a,'Python workshop').getByRole('button',{name:'Edit',exact:true}).click();
    await composer(a).fill('Python edited');
    await a.getByRole('button',{name:'Save',exact:true}).click();
    await bubble(b,'Python edited').getByText('Edited',{exact:true}).waitFor();
    await b.getByRole('textbox',{name:'Search messages'}).fill('Python edited');
    await bubble(b,'Python edited').waitFor();
    await b.getByRole('textbox',{name:'Search messages'}).fill('');
    await bubble(a,'Python edited').getByRole('button',{name:'Delete message',exact:true}).click();
    await bubble(b,'Message deleted').waitFor();
    // Reconnect recovery: disconnect the account signal on B, send while B is
    // on a different page, and then restore the subscription.
    await b.goto(base+'/dashboard');
    await b.waitForFunction(()=>typeof window.testRealtimeDisconnect==='function');
    await b.evaluate(()=>window.testRealtimeDisconnect());
    await composer(a).fill('While disconnected');
    await composer(a).press('Enter');
    await bubble(a,'While disconnected').waitFor();
    await b.evaluate(()=>window.testRealtimeReconnect());
    await nav(b).getByLabel('1 unread messages').waitFor();
    await nav(b).click();
    await b.getByRole('button',{name:/Viewer.*While disconnected/}).click();
    await bubble(b,'While disconnected').waitFor();
    const id=await b.evaluate(()=>JSON.parse(localStorage.chatRows)[0].id);
    await b.reload();
    await bubble(b,'While disconnected').waitFor();
    // Opening a conversation profile uses the real peer modal.
    await b.locator('header button').filter({hasText:'Viewer'}).last().click();
    await b.getByRole('dialog').getByText('Viewer biography').waitFor();
    await b.keyboard.press('Escape');

    // Add older fixture history to exercise paging and no duplicate event merge.
    await a.evaluate(()=>{
      const chats=JSON.parse(localStorage.chatRows),chat=chats[0];
      let sequence=Number(localStorage.chatSequence||0);
      for(let i=0;i<55;i++){
        const n=++sequence;
        chat.messages.push({id:crypto.randomUUID(),conversation_id:chat.id,sender_id:'me-test',message_no:n,change_no:n,body:'History '+i,reply_to:null,is_intro:false,created_at:new Date().toISOString(),deleted_at:null,edited_at:null});
      }
      chat.version++;localStorage.chatSequence=String(sequence);localStorage.chatRows=JSON.stringify(chats);
    });
    await b.reload();
    await bubble(b,'History 54').waitFor();
    assert.equal(await bubble(b,'History 0').count(),0);
    await b.getByRole('button',{name:'Load older messages'}).click();
    await bubble(b,'History 0').waitFor();
    const ids=await b.locator('[id^="message-"]').evaluateAll(nodes=>nodes.map(n=>n.id));
    assert.equal(new Set(ids).size,ids.length);
    // While reading earlier history, incoming messages must not move the viewport
    // or advance the unread cursor until the recipient jumps to the latest.
    await b.getByTestId('chat-scroll').evaluate(el=>{el.scrollTop=0;el.dispatchEvent(new Event('scroll'));});
    await composer(a).fill('New while reading older');
    await composer(a).press('Enter');
    await bubble(a,'New while reading older').waitFor();
    await b.bringToFront();
    await b.getByRole('button',{name:/1 new messages/}).waitFor();
    assert.ok(await b.getByTestId('chat-scroll').evaluate(el=>el.scrollTop<100));
    await nav(b).getByLabel('1 unread messages').waitFor();
    await b.getByRole('button',{name:/1 new messages/}).click();
    await bubble(b,'New while reading older').waitFor();
    await nav(b).getByLabel('1 unread messages').waitFor({state:'hidden'});


    // Remove friendship and restore it while preserving history.
    await a.goto(base+'/friends');
    await a.getByRole('button',{name:'Remove friend'}).click();
    await b.bringToFront();
    await b.getByText(/Conversation history is available/).waitFor();
    assert.equal(await composer(b).isDisabled(),true);
    await a.goto(base+'/discover');await dana.getByRole('button',{name:'Add Friend',exact:true}).click();
    await b.getByRole('button',{name:'Accept',exact:true}).click();
    await b.waitForFunction(()=>!document.querySelector('textarea[aria-label="Type a message..."]').disabled);
    await bubble(b,'History 54').waitFor();
    // Demo is local-only and does not alter the persisted database or unread count.
    await a.goto(base+'/messages');
    const snapshot=await a.evaluate(()=>JSON.stringify(JSON.parse(localStorage.chatRows).map(chat=>chat.messages)));
    await a.getByRole('button',{name:'Demo Mode',exact:true}).click();
    await a.getByText(/Simulated conversations/).waitFor();
    const demoList=a.locator('button').filter({hasText:'Madina'}).first();
    await demoList.click();
    await composer(a).fill('Demo only');
    await composer(a).press('Enter');
    await a.locator('p:visible').filter({hasText:/^Demo only$/}).last().waitFor();
    assert.equal(await a.evaluate(()=>JSON.stringify(JSON.parse(localStorage.chatRows).map(chat=>chat.messages))),snapshot);
    await a.getByRole('button',{name:'Return to real messages'}).click();
    assert.equal(await a.getByText('Demo only',{exact:true}).count(),0);

    // Login persistence and locale switch through existing settings.
    await b.goto(base+'/messages?chat='+id);
    await bubble(b,'History 54').waitFor();
    await b.getByRole('button',{name:'Account menu'}).click();
    await b.getByRole('button',{name:'Sign Out'}).click();
    await b.waitForURL('**/login');
    await b.locator('#email').fill('test@example.invalid');await b.locator('#password').fill('test-password');
    await b.locator('form button[type=submit]').click();await b.waitForURL('**/dashboard');
    await b.goto(base+'/messages?chat='+id);
    await bubble(b,'History 54').waitFor();
    assert.equal(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    for(const [label,heading] of [['Русский','Сообщения'],['Қазақша','Хабарламалар'],['English','Messages']]){
      await b.goto(base+'/settings');await b.getByRole('button',{name:label,exact:true}).click();
      await b.goto(base+'/messages?chat='+id);
      await b.getByRole('heading',{name:heading,exact:true}).waitFor();
      await bubble(b,'History 54').waitFor();
    }
    console.log('PASS messaging',engine.name(),mobile?'mobile':'desktop');
  }finally{await browser.close();}
}
try {
  for(const engine of process.env.BROWSER_ENGINE==='webkit'?[webkit]:[chromium]){
    for(const mobile of [false,true])await check(engine,mobile);
  }
}catch(error){console.error(error.message);process.exitCode=1;}
