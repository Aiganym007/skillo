export const stub = `
const fixture = { id:'me-test', full_name:'Viewer', university:'Kazakh-British Technical University',
  degree_level:'bachelor', academic_major:'Computer Science', study_year:2, setup_complete:true,
  profile_revision:1, available_days:['Mon','Fri'], meeting_format:'both',
  profile_tags:[{kind:'teach',label:'Python',position:1},{kind:'learn',label:'English',position:1},{kind:'interest',label:'Chess',position:1}] };
const actor = () => localStorage.meetupViewer || 'me-test';
const getProfile = () => actor()==='me-test' ? JSON.parse(localStorage.profile || 'null') || fixture : {...fixture,id:actor(),full_name:'Dana Test'};
const meetupRows = () => JSON.parse(localStorage.meetupRows || '[]');
const noticeRows = () => JSON.parse(localStorage.meetupNotices || '[]');
const session = () => localStorage.signedOut === 'yes' ? null : {user:{id:actor(),user_metadata:{}}};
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
  from(table){
    if(table==='meetup_notifications')return {select(){return this},order(){return this},limit(){return this},async abortSignal(){return {data:noticeRows().filter(n=>n.recipient_id===actor())}}};
    return {select(){return this},eq(){return this},abortSignal(){return this},single(){return {data:getProfile()}}}},

  storage:{from(){return {
    async createSignedUrls(paths){return {data:paths.map(path=>({path,signedUrl:image}))}},
    async download(){return {data:await(await fetch(image)).blob()}},
    async upload(path){localStorage.uploaded=path;return {}},
    async remove(paths){localStorage.removed=paths[0];return {}}
  }}},
  rpc(name,v){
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
