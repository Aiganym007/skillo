export const stub = `
const fixture = { id:'me-test', full_name:'Viewer', university:'Kazakh-British Technical University',
  degree_level:'bachelor', academic_major:'Computer Science', study_year:2, setup_complete:true,
  profile_revision:1, available_days:['Mon','Fri'], meeting_format:'both',
  profile_tags:[{kind:'teach',label:'Python',position:1},{kind:'learn',label:'English',position:1},{kind:'interest',label:'Chess',position:1}] };
const actor = () => sessionStorage.chatViewer || localStorage.meetupViewer || 'me-test';
const chatTesting = () => !!sessionStorage.chatViewer;
const authStorage = () => chatTesting() ? sessionStorage : localStorage;
const getProfile = () => actor()==='me-test' ? JSON.parse(localStorage.profile || 'null') || fixture : {...fixture,id:actor(),full_name:'Dana Test'};
const meetupRows = () => JSON.parse(localStorage.meetupRows || '[]');
const noticeRows = () => JSON.parse(localStorage.meetupNotices || '[]');
const session = () => authStorage().signedOut === 'yes' ? null : {user:{id:actor(),user_metadata:{}}};
let listener;
const signIn = () => { authStorage().removeItem('signedOut'); listener('SIGNED_IN',session()); return {data:{session:session()}}; };
const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==';
const rows = [
  {...fixture, id:'b',full_name:'Dana Test',skills_to_teach:['English'],skills_to_learn:['Python'],interests:['Chess'],avatar_path:'b/abc.png',bio:'Real candidate biography'},
  {...fixture, id:'a',full_name:'Aruzhan Test',university:'Nazarbayev University',academic_major:'Law',skills_to_teach:['Law'],skills_to_learn:[],interests:[],available_days:['Wed'],meeting_format:'in_person'},
  {...fixture,id:'me-test',full_name:'Excluded viewer'},
].sort((a,b)=>a.id.localeCompare(b.id));

const chatRows=()=>JSON.parse(localStorage.chatRows||'[]');
const rawFriends=()=>JSON.parse(localStorage.chatFriends||'[]');
const friendship=(peer)=>rawFriends().find(f=>[f.requester,f.recipient].includes(actor())&&[f.requester,f.recipient].includes(peer));
const peerFor=chat=>chat.members.find(id=>id!==actor());
const chatMode=chat=>{
  const f=friendship(peerFor(chat));
  if(f?.status==='accepted')return 'friends';
  if(!f)return 'closed';
  if(f.recipient===actor())return 'incoming';
  return chat.introUsed||chat.everFriends?'waiting':'intro';
};
const profileFor=id=>id==='me-test'?{...fixture,full_name:'Viewer',bio:'Viewer biography'}:rows.find(p=>p.id===id);
const realtimeListeners=new Set();
const bus=new BroadcastChannel('skillo-test-chat-events');
function emit(event){for(const fn of realtimeListeners)fn(event);}
bus.onmessage=e=>emit(e.data);
function broadcast(event){emit(event);bus.postMessage(event);}
function signal(chat){broadcast({kind:'change',members:chat.members,conversation:chat.id});}
function saveChats(chats,changed){for(const chat of changed)chat.version++;localStorage.chatRows=JSON.stringify(chats);for(const chat of changed)signal(chat);}
function nextChange(){const n=Number(localStorage.chatSequence||0)+1;localStorage.chatSequence=String(n);return n;}
const failure=message=>Promise.resolve({error:{message}});
const channels=new Map();
function createChannel(topic){
  if(channels.has(topic))return channels.get(topic);
  const handlers=[];let listener;let status;let subscribed=false;
  const channel={
    on(kind,filter,callback){handlers.push({kind,filter,callback});return this;},
    subscribe(callback){
      if(subscribed)throw Error('duplicate subscription');
      subscribed=true;status=callback;
      listener=event=>{
        for(const h of handlers){
          if(event.kind==='change'&&h.kind==='postgres_changes'&&event.members.includes(actor())&&topic==='skillo-chat:'+actor())h.callback({new:{conversation_id:event.conversation,profile_id:actor()}});
          if(event.kind==='typing'&&h.kind==='broadcast'&&event.topic===topic&&event.payload.sender!==actor())h.callback({payload:event.payload});
        }
      };
      realtimeListeners.add(listener);
      if(topic.startsWith('skillo-chat:')){
        window.testRealtimeDisconnect=()=>{realtimeListeners.delete(listener);status('CHANNEL_ERROR');};
        window.testRealtimeReconnect=()=>{realtimeListeners.add(listener);status('SUBSCRIBED');};
      }
      queueMicrotask(()=>callback('SUBSCRIBED'));return this;
    },
    async send(event){broadcast({kind:'typing',topic,payload:event.payload});return 'ok';},
    close(){realtimeListeners.delete(listener);channels.delete(topic);}
  };
  channels.set(topic,channel);return channel;
}
export const supabase = {
  channel:createChannel,
  async removeChannel(channel){await new Promise(resolve=>setTimeout(resolve,30));channel.close();return 'ok';},
  auth:{
    onAuthStateChange(cb){listener=cb;cb('INITIAL_SESSION',session());return {data:{subscription:{unsubscribe(){}}}}},
    async signInWithPassword(){return signIn()},
    async signUp(args){localStorage.profile=JSON.stringify({...fixture,full_name:args.options.data.full_name,setup_complete:false,university:'',degree_level:null,academic_major:null});return signIn()},
    async signOut(){authStorage().signedOut='yes';listener('SIGNED_OUT',null);return {error:null}}
  },
  from(table){
    if(table==='chat_messages')return {chat:null,ids:[],select(){return this},eq(key,id){this.chat=id;return this},in(key,ids){this.ids=ids;return this},async abortSignal(){return {data:chatRows().find(c=>c.id===this.chat&&c.members.includes(actor()))?.messages.filter(m=>this.ids.includes(m.id))||[]}}};
    if(table==='meetup_notifications')return {select(){return this},order(){return this},limit(){return this},async abortSignal(){return {data:noticeRows().filter(n=>n.recipient_id===actor())}}};
    return {select(){return this},eq(){return this},abortSignal(){return this},single(){return {data:getProfile()}}}},

  storage:{from(){return {
    async createSignedUrls(paths){return {data:paths.map(path=>({path,signedUrl:image}))}},
    async download(){return {data:await(await fetch(image)).blob()}},
    async upload(path){localStorage.uploaded=path;return {}},
    async remove(paths){localStorage.removed=paths[0];return {}}
  }}},
  rpc(name,v){
    // Simulated Step 10 RPC responses. SQL ranking and security are tested separately.
    if(name.startsWith('search_skillo_'))return {async abortSignal(){
      window.searchCalls=(window.searchCalls||0)+1;
      const q=v.p_query.toLowerCase().trim(), f=v.p_filters||{};
      // Deliberately ignore AbortSignal so the browser test exercises stale-response protection.
      await new Promise(resolve=>setTimeout(resolve,q==='dana'?650:80));
      if(localStorage.searchMode==='error')return {error:{message:'fixture search error'}};
      if(localStorage.searchMode==='empty')return {data:{items:[],total:0}};
      const aliases={'кбту':'kazakh-british technical university','қбту':'kazakh-british technical university','kbtu':'kazakh-british technical university','английский':'english','ағылшын тілі':'english','компьютерные науки':'computer science'};
      const norm=value=>aliases[String(value||'').toLowerCase()]||String(value||'').toLowerCase();
      const matches=(value,term=q)=>!term||norm(value).includes(norm(term));
      const profiles=[...rows,...JSON.parse(localStorage.searchExtra||'[]')].filter(p=>p.id!==actor()&&p.setup_complete);
      let items=[];
      if(name==='search_skillo_students'){
        items=profiles.filter(p=>[p.full_name,p.university,p.academic_major,p.bio,...(p.skills_to_teach||[]),...(p.skills_to_learn||[])].some(value=>matches(value))
          &&(!f.skill||(f.direction!=='learn'&&(p.skills_to_teach||[]).some(s=>norm(s)===f.skill))||(f.direction!=='teach'&&(p.skills_to_learn||[]).some(s=>norm(s)===f.skill)))
          &&matches(p.university,f.university||'')&&matches(p.academic_major,f.major||'')
          &&(!f.teach||(p.skills_to_teach||[]).some(s=>matches(s,f.teach)))&&(!f.learn||(p.skills_to_learn||[]).some(s=>matches(s,f.learn)))
          &&(!f.format||p.meeting_format===f.format||p.meeting_format==='both')&&(!f.days||f.days.every(d=>p.available_days.includes(d)))
          &&(!f.minimum||(p.id==='b'?100:10)>=f.minimum))
          .map(p=>({...p,relevance:norm(p.full_name)===q?100:60,compatibility:p.id==='b'?100:10}));
        items.sort((a,b)=>b.relevance-a.relevance||b.compatibility-a.compatibility||a.id.localeCompare(b.id));
      }else if(name==='search_skillo_skills'){
        const groups=new Map();for(const p of profiles){for(const [kind,values] of [['teaching',p.skills_to_teach||[]],['learning',p.skills_to_learn||[]]]){
          for(const label of new Set(values)){const key=norm(label);if(!matches(label))continue;if(!groups.has(key))groups.set(key,{key,label,teaching:0,learning:0,students:0,relevance:100,upcoming:meetupRows().some(m=>!m.cancelled_at&&norm(m.topic)===key),previews:[]});
            const group=groups.get(key);group[kind]++;if(!group.previews.some(x=>x.id===p.id)){group.students++;group.previews.push({id:p.id,name:p.full_name});}
          }
        }}
        items=[...groups.values()].filter(s=>(!f.teaching||s.teaching)&&(!f.learning||s.learning)&&(!f.upcoming||s.upcoming)).sort((a,b)=>a.key.localeCompare(b.key));
      }else{
        items=meetupRows().filter(m=>m.members.includes(actor())||!m.cancelled_at).filter(m=>[m.title,m.topic,m.description,m.organizer_name,m.category,m.meeting_format].some(value=>matches(value))
          &&(!f.skill||norm(m.topic)===f.skill)&&(!f.category||m.category===f.category)&&(!f.format||m.meeting_format===f.format)&&(!f.capacity||m.members.length<m.capacity))
          .map(m=>{const {meeting_link,location,members,...summary}=m;return {...summary,relevance:100,joined:members.includes(actor()),participant_count:members.length};});
      }
      return {data:{total:items.length,items:items.slice(v.p_offset,v.p_offset+v.p_limit)}};
    }};
    if(name==='list_chats')return {async abortSignal(){
      if(v.p_after)return {data:[]};
      return {data:chatRows().filter(c=>c.members.includes(actor())).filter(c=>c.messages.length||chatMode(c)==='friends'||chatMode(c)==='intro').map(c=>{
        const peer=profileFor(peerFor(c)),last=c.messages.at(-1),f=friendship(peer.id);
        return {...peer,id:c.id,peer_id:peer.id,last_body:last?.body??null,last_sender:last?.sender_id??null,last_at:last?.created_at??c.createdAt,
          last_deleted:!!last?.deleted_at,unread_count:c.messages.filter(m=>m.sender_id!==actor()&&m.message_no>(c.read[actor()]||0)&&!m.deleted_at).length,
          read_through:c.read[actor()]||0,peer_read_through:c.read[peer.id]||0,version:c.version,mode:chatMode(c),relationship_id:f?.id??null,has_messages:!!last};
      })};
    }};
    if(name==='open_chat'){
      let chats=chatRows(),chat=chats.find(c=>c.members.includes(actor())&&c.members.includes(v.p_peer));
      if(!chat){
        const f=friendship(v.p_peer);
        if(!f||!(f.status==='accepted'||f.requester===actor()))return failure('chat_forbidden');
        chat={id:crypto.randomUUID(),members:[actor(),v.p_peer],createdAt:new Date().toISOString(),version:0,read:{},introUsed:false,everFriends:f.status==='accepted',messages:[]};
        chats.push(chat);saveChats(chats,[chat]);
      }
      return Promise.resolve({data:chat.id});
    }
    if(name==='chat_message_page')return {async abortSignal(){
      const chat=chatRows().find(c=>c.id===v.p_conversation&&c.members.includes(actor()));
      if(!chat)return {error:{message:'chat_forbidden'}};
      if(v.p_changed_after!==null)return {data:chat.messages.filter(m=>m.change_no>v.p_changed_after).sort((a,b)=>a.change_no-b.change_no).slice(0,100)};
      return {data:chat.messages.filter(m=>(!v.p_before||m.message_no<v.p_before)&&(!v.p_search||m.body?.toLowerCase().includes(v.p_search.toLowerCase()))).sort((a,b)=>b.message_no-a.message_no).slice(0,50)};
    }};
    if(name==='send_chat_message'){
      const chats=chatRows(),chat=chats.find(c=>c.id===v.p_conversation&&c.members.includes(actor()));
      if(!chat)return failure('chat_forbidden');
      const prev=chat.messages.find(m=>m.id===v.p_id);
      if(prev)return Promise.resolve({data:prev});
      const mode=chatMode(chat);
      if(!['friends','intro'].includes(mode))return failure('chat_forbidden');
      const n=nextChange();
      const m={id:v.p_id,conversation_id:chat.id,sender_id:actor(),message_no:n,change_no:n,body:v.p_body,reply_to:v.p_reply,is_intro:mode==='intro',created_at:new Date().toISOString(),edited_at:null,deleted_at:null};
      if(mode==='intro')chat.introUsed=true;
      chat.messages.push(m);saveChats(chats,[chat]);return Promise.resolve({data:m});
    }
    if(name==='modify_chat_message'){
      const chats=chatRows(),chat=chats.find(c=>c.messages.some(m=>m.id===v.p_id&&m.sender_id===actor()));
      if(!chat)return failure('chat_forbidden');
      const m=chat.messages.find(m=>m.id===v.p_id);
      if(v.p_action==='edit'){m.body=v.p_body;m.edited_at=new Date().toISOString();}
      else{m.body=null;m.deleted_at=new Date().toISOString();}
      m.change_no=nextChange();saveChats(chats,[chat]);return Promise.resolve({data:m});
    }
    if(name==='read_chat'){
      const chats=chatRows(),chat=chats.find(c=>c.id===v.p_conversation&&c.members.includes(actor()));
      if(!chat)return failure('chat_forbidden');
      if((chat.read[actor()]||0)<v.p_through){chat.read[actor()]=v.p_through;saveChats(chats,[chat]);}
      return Promise.resolve({data:null});
    }
    if(name==='chat_peer_profile')return {async abortSignal(){
      const p=profileFor(v.p_peer);
      return {data:{id:p.id,name:p.full_name,university:p.university,degreeLevel:p.degree_level,major:p.academic_major,year:p.study_year,bio:p.bio,interests:p.interests||[],skillsToTeach:p.skills_to_teach||[],skillsToLearn:p.skills_to_learn||[],avatar_path:p.avatar_path}};
    }};
    if(name==='list_meetups')return {async abortSignal(){
      await new Promise(resolve=>setTimeout(resolve,100));
      if(localStorage.meetupsMode==='error')return {error:{message:'test error'}};
      if(v.p_after)return {data:[]};
      return {data:meetupRows().filter(m=>m.members.includes(actor())||!m.cancelled_at).map(m=>{
        const {meeting_link,location,members,...summary}=m;
        return {...summary,joined:members.includes(actor()),participant_count:members.length};
      })};
    }};
    if(name==='meetup_details')return {async abortSignal(){
      const m=meetupRows().find(m=>m.id===v.p_id);
      if(!m||!m.members.includes(actor()))return {error:{message:'meetup_forbidden'}};
      return {data:{meeting_link:m.cancelled_at?null:m.meeting_link,location:m.cancelled_at?null:m.location,
        participants:m.members.map(id=>({id,name:id==='me-test'?'Viewer':'Dana Test',avatar_path:id==='b'?'b/abc.png':null}))}};
    }};
    if(name==='save_meetup'){
      const items=meetupRows(),old=items.find(m=>m.id===v.p_id);
      const changed={id:v.p_id,title:v.p_title,description:v.p_description,topic:v.p_topic,category:v.p_category,
        starts_at:v.p_starts_at,duration_minutes:v.p_duration,meeting_format:v.p_format,capacity:v.p_capacity,
        meeting_link:v.p_format==='online'?v.p_link:null,location:v.p_format==='in_person'?v.p_location:null};
      if(old){
        if(old.organizer_id!==actor()||old.revision!==v.p_revision||old.members.length>v.p_capacity)return Promise.resolve({error:{message:'meetup_changed'}});
        Object.assign(old,changed);old.revision++;
        const notices=noticeRows();
        for(const member of old.members.filter(id=>id!==actor()))notices.push({id:crypto.randomUUID(),meetup_id:old.id,recipient_id:member,kind:'updated',meetup_title:old.title,created_at:new Date().toISOString(),read_at:null});
        localStorage.meetupNotices=JSON.stringify(notices);
      }else items.push({...changed,organizer_id:actor(),organizer_name:getProfile().full_name,organizer_avatar_path:null,cancelled_at:null,revision:0,participant_version:0,members:[actor()]});
      localStorage.meetupRows=JSON.stringify(items);return Promise.resolve({data:v.p_id});
    }
    if(name==='change_meetup'){
      const items=meetupRows(),m=items.find(m=>m.id===v.p_id);
      if(!m||m.cancelled_at)return Promise.resolve({error:{message:'meetup_closed'}});
      if(v.p_action==='join'){
        if(m.members.includes(actor())||m.members.length>=m.capacity)return Promise.resolve({error:{message:'meetup_full'}});
        m.members.push(actor());m.participant_version++;
      }else if(v.p_action==='leave'){
        m.members=m.members.filter(id=>id!==actor());m.participant_version++;
      }else if(v.p_action==='cancel'){
        m.cancelled_at=new Date().toISOString();m.revision++;
        const notices=noticeRows();
        for(const member of m.members.filter(id=>id!==actor()))notices.push({id:crypto.randomUUID(),meetup_id:m.id,recipient_id:member,kind:'cancelled',meetup_title:m.title,created_at:new Date().toISOString(),read_at:null});
        localStorage.meetupNotices=JSON.stringify(notices);
      }
      localStorage.meetupRows=JSON.stringify(items);return Promise.resolve({data:null});
    }
    if(name==='read_meetup_notification'){
      localStorage.meetupNotices=JSON.stringify(noticeRows().map(n=>n.recipient_id===actor()&&n.id===v.p_id?{...n,read_at:new Date().toISOString()}:n));
      return Promise.resolve({data:null});
    }
    if(name==='list_friendships')return {async abortSignal(){
      if(localStorage.friendsMode==='error')return {error:{message:'test error'}};
      const relationships=chatTesting()?rawFriends().filter(f=>[f.requester,f.recipient].includes(actor())).map(f=>({
        relationship_id:f.id,peer_id:f.requester===actor()?f.recipient:f.requester,status:f.status,direction:f.requester===actor()?'outgoing':'incoming',created_at:f.created_at
      })):JSON.parse(localStorage.relationships||'[]');
      return {data:v.p_after?[]:relationships.map(row=>{
        const peer=profileFor(row.peer_id);
        return {...peer,...row};
      })};
    }};
    if(name==='change_friendship'){
      if(chatTesting()){
        const friends=rawFriends(),row=friends.find(f=>f.id===v.p_relationship_id),target=row?(row.requester===actor()?row.recipient:row.requester):v.p_target;
        if(v.p_action==='send')friends.push({id:crypto.randomUUID(),requester:actor(),recipient:v.p_target,status:'pending',created_at:new Date().toISOString()});
        else if(v.p_action==='accept'&&row?.recipient===actor())row.status='accepted';
        else if(row)friends.splice(friends.indexOf(row),1);
        else return failure('unavailable');
        localStorage.chatFriends=JSON.stringify(friends);
        const chats=chatRows(),changed=chats.filter(c=>c.members.includes(actor())&&c.members.includes(target));
        if(v.p_action==='accept')for(const chat of changed)chat.everFriends=true;
        saveChats(chats,changed);return Promise.resolve({error:null});
      }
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
