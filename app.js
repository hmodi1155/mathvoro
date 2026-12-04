const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const equations={daily:['2+3=5','4*2=8','9-4=5','8/2=4','6+1=7','3*3=9','7-2=5'],genius:['15-3*2=9','18/3+2=8','24/3+1=9','20-4*3=8','30/5+2=8','18-2*5=8','12/3+5=9']};
const defaults={date:'',mode:'daily',practice:false,streak:0,maxStreak:0,played:0,wins:0,dist:[0,0,0,0,0,0],games:{}};
let stored={};
try{stored=JSON.parse(localStorage.getItem('cipherState')||'{}')||{}}catch{stored={}}
const state={...defaults,...stored,games:stored.games&&typeof stored.games==='object'?stored.games:{},dist:Array.isArray(stored.dist)?stored.dist:defaults.dist};
let mode='daily', target='', guess='', row=0, over=false, lang='ar';
let quickMode=false,quickStartedAt=0,quickTimerHandle=null,quickSolved=0,quickFailed=0,quickLastTarget='',quickSessionKey='',quickUsedTargets=new Set();
const today=new Date(); const localDate=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-'); const params=new URLSearchParams(location.search); const requestedDate=params.get('challengeDate'); const dateKey=requestedDate&&/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)?requestedDate:localDate; const requestedMode=params.get('mode'); if(requestedMode==='genius'||requestedMode==='daily') mode=requestedMode; if(requestedDate) state.practice=false; const hash=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
function buildEquationPools(){
 const daily=new Set(),genius=new Set(),ops=['+','-','*','/'];
 const evaluate=expression=>{
  try{return Function('return '+expression)()}catch{return NaN}
 };
 // Daily puzzles keep their five-tile format.
 for(let a=1;a<=9;a++)for(let b=1;b<=9;b++)for(const op of ops){
  const value=evaluate(a+op+b);
  if(Number.isInteger(value)&&value>=0&&value<=9)daily.add(a+op+b+'='+value);
 }
 // Genius: two-digit first operand, then two one-digit operands.
 for(let a=10;a<=99;a++)for(let b=1;b<=9;b++)for(let c=1;c<=9;c++)for(const op1 of ops)for(const op2 of ops){
  const expression=a+op1+b+op2+c,value=evaluate(expression);
  if(Number.isInteger(value)&&value>=0&&value<=9)genius.add(expression+'='+value);
 }
 // Genius: two two-digit operands and a two-digit answer (8 tiles).
 for(let a=10;a<=99;a++)for(let b=10;b<=99;b++)for(const op of ops){
  const expression=a+op+b,value=evaluate(expression);
  if(Number.isInteger(value)&&value>=10&&value<=99)genius.add(expression+'='+value);
 }
 // Genius: three one-digit operands with a two-digit answer (8 tiles).
 for(let a=1;a<=9;a++)for(let b=1;b<=9;b++)for(let c=1;c<=9;c++)for(const op1 of ops)for(const op2 of ops){
  const expression=a+op1+b+op2+c,value=evaluate(expression);
  if(Number.isInteger(value)&&value>=10&&value<=99)genius.add(expression+'='+value);
 }
 equations.daily=[...daily];
 equations.genius=[...genius];
}
buildEquationPools();
function chooseTarget(){const list=equations[mode]; return list[hash(dateKey+mode)%list.length]}
function gameKey(){return dateKey+mode+(state.practice?'p':'')}
function sharePattern(){const saved=state.games[gameKey()];const guesses=saved?.guesses||[];return guesses.map(g=>feedback(g).map(x=>x==='correct'?'🟩':x==='present'?'🟨':'⬛').join('')).join('\n')}
function validEquation(s){if(!s.includes('=')||s.indexOf('=')!==s.lastIndexOf('=')||!/^[0-9+\-*/=]+$/.test(s))return false; const [a,b]=s.split('=');if(!a||!b||!/^[0-9]+$/.test(b)||/[+\-*/]$/.test(a)||/^[+*/]/.test(a))return false; try{return Function('return '+a)()===Number(b)&&Number.isFinite(Function('return '+a)())}catch{return false}}
function init(){mathVoroHintUsed=false;const hint=$('#hintBtn');if(hint){const t=mvProgressText[window.mathvoroLanguage||'ar']||mvProgressText.en;hint.textContent=t.hint;hint.disabled=!state.practice;}if(quickMode){const list=equations[mode];let pool=list.filter(item=>!quickUsedTargets.has(item));if(!pool.length){quickUsedTargets.clear();pool=list.filter(item=>item!==quickLastTarget)}target=pool[Math.floor(Math.random()*pool.length)];quickUsedTargets.add(target);quickLastTarget=target}else if(state.practice){const list=equations[mode],choices=list.filter(item=>item!==target),pool=choices.length?choices:list;target=pool[Math.floor(Math.random()*pool.length)]}else{target=chooseTarget()} const key=gameKey(); let saved=quickMode?null:state.games[key]; if(saved?.guesses?.some(g=>g.length!==target.length)){delete state.games[key];localStorage.setItem('cipherState',JSON.stringify(state));saved=null;} if(!state.practice&&!quickMode){if(!saved){saved={guesses:[],row:0,over:false,startedAt:Date.now()};state.games[key]=saved}else if(!saved.startedAt){saved.startedAt=Date.now();state.games[key]=saved}localStorage.setItem('cipherState',JSON.stringify(state))} row=saved?.row||0; over=!!saved?.over; $('#board').innerHTML=''; for(let r=0;r<6;r++){const el=document.createElement('div');el.className='row';el.style.gridTemplateColumns=`repeat(${target.length},1fr)`;for(let i=0;i<target.length;i++){const t=document.createElement('div');t.className='tile';t.dataset.r=r;t.dataset.i=i;el.append(t)}$('#board').append(el)}; renderKeypad(); updateStats(); if(saved?.guesses) saved.guesses.forEach((g,i)=>paint(g,i)); $('#attemptLabel').textContent=quickMode?'المحاولة 1 من 6':`المحاولة ${Math.min(row+1,6)} من 6`;if(quickMode)updateQuickTimerDisplay();}
function renderKeypad(){const keys=['1','2','3','4','5','6','7','8','9','0','+','-','*','/','='];const locale=window.mathvoroLanguage||document.documentElement.lang||'ar';const labels={ar:'إرسال',en:'Enter',es:'Enviar',fr:'Valider',de:'Eingabe',pt:'Enviar',tr:'Gönder',hi:'जमा करें',id:'Kirim',ja:'送信'};const submitLabel=labels[locale]||labels.en;$('#keypad').innerHTML=keys.map(k=>`<button class="key" data-key="${k}">${k}</button>`).join('')+`<button class="key wide" data-key="back">⌫</button><button class="key wide" data-key="enter">${submitLabel}</button>`;$('#keypad .key').forEach(b=>b.addEventListener('click',event=>{event.preventDefault();press(b.dataset.key)}))}
function press(k){if(over)return;if(k==='back'){guess=guess.slice(0,-1)}else if(k==='enter'){submit();return}else if(guess.length<target.length)guess+=k;syncCurrent()}
function syncCurrent(){const tiles=$('.tile').filter(t=>+t.dataset.r===row);tiles.forEach((t,i)=>{t.textContent=guess[i]||'';t.classList.toggle('filled',!!guess[i])})}
function feedback(g){let out=Array(g.length).fill('absent'), counts={};[...target].forEach(c=>counts[c]=(counts[c]||0)+1);[...g].forEach((c,i)=>{if(c===target[i]){out[i]='correct';counts[c]--}});[...g].forEach((c,i)=>{if(out[i]==='absent'&&counts[c]>0){out[i]='present';counts[c]--}});return out}
function paint(g,r){const f=feedback(g);[...g].forEach((c,i)=>{$(`.tile[data-r="${r}"][data-i="${i}"]`).textContent=c;setTimeout(()=>{const t=$(`.tile[data-r="${r}"][data-i="${i}"]`);t.classList.add(f[i]);const k=$(`.key[data-key="${CSS.escape(c)}"]`);if(k&&!k.classList.contains('correct'))k.classList.add(f[i])},i*35)})}

/* Supabase leaderboard */
const SUPABASE_URL='https://ugnjnsgtssecwgrjnzor.supabase.co';
const SUPABASE_KEY='sb_publishable_U_Z_rSMxFKZeBzWAWVVBqQ_BnmCrJKl';
let sb=null, leaderboardMode='daily', profileRemoteWins=null;

// First-party cookie fallback for browsers that fail to retain Web Storage.
function writePlayerCookie(key,value){
 try{document.cookie=key+'='+encodeURIComponent(value)+'; Max-Age=31536000; Path=/; SameSite=Lax; Secure'}catch{}
}
function readPlayerCookie(key){
 try{const item=document.cookie.split('; ').find(part=>part.startsWith(key+'='));return item?decodeURIComponent(item.slice(key.length+1)):''}catch{return ''}
}
function persistPlayerIdentity(session,name){
 if(session?.refresh_token)writePlayerCookie('mv_refresh',session.refresh_token);
 if(session?.user?.id)writePlayerCookie('mv_player_code',session.user.id.slice(0,8).toUpperCase());
 if(name)writePlayerCookie('mv_player_name',name);
}
// Durable backup for the player's anonymous Supabase session.
function savePlayerSessionBackup(session){
 return new Promise((resolve,reject)=>{
  try{
   const request=indexedDB.open('mathvoro-player-storage',1);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('sessions'))request.result.createObjectStore('sessions')};
   request.onsuccess=()=>{
    const db=request.result,tx=db.transaction('sessions','readwrite');
    tx.objectStore('sessions').put(session,'leaderboard-session');
    tx.oncomplete=()=>{db.close();resolve(true)};
    tx.onerror=()=>{db.close();reject(tx.error||new Error('تعذر حفظ النسخة الاحتياطية'))};
   };
   request.onerror=()=>reject(request.error||new Error('تعذر فتح التخزين الاحتياطي'));
  }catch(error){reject(error)}
 });
}
function readPlayerSessionBackup(){
 return new Promise((resolve)=>{
  try{
   const request=indexedDB.open('mathvoro-player-storage',1);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('sessions'))request.result.createObjectStore('sessions')};
   request.onsuccess=()=>{
    const db=request.result,tx=db.transaction('sessions','readonly'),get=tx.objectStore('sessions').get('leaderboard-session');
    get.onsuccess=()=>{const value=get.result||null;db.close();resolve(value)};
    get.onerror=()=>{db.close();resolve(null)};
   };
   request.onerror=()=>resolve(null);
  }catch{resolve(null)}
 });
}
const LAST_PLAYER_KEY='mathvoro_last_player';
function playerStatsKey(name){return 'mathvoro_profile_'+encodeURIComponent(String(name||'').trim().toLowerCase())}
function currentPlayerStats(){return {wins:Number(state.wins)||0,played:Number(state.played)||0,streak:Number(state.streak)||0,maxStreak:Number(state.maxStreak)||0,dist:Array.isArray(state.dist)?state.dist.slice():[0,0,0,0,0,0]}}
function saveNamedPlayerStats(name){const clean=String(name||'').trim();if(!clean)return;try{localStorage.setItem(LAST_PLAYER_KEY,clean);localStorage.setItem(playerStatsKey(clean),JSON.stringify(currentPlayerStats()))}catch(e){console.warn('Player profile save failed',e)}}
function restoreNamedPlayerStats(){
 let name='';
 try{name=(localStorage.getItem(LAST_PLAYER_KEY)||'').trim()||(localStorage.getItem('mathvoroDisplayName')||'').trim()||(readPlayerCookie('mv_player_name')||'').trim()}catch{}
 // Recover the saved player name from the per-player stats key if the name keys are missing.
 if(!name){try{const key=Object.keys(localStorage).find(k=>k.startsWith('mathvoro_profile_'));if(key)name=decodeURIComponent(key.slice('mathvoro_profile_'.length))}catch{}}
 if(!name)return '';
 try{
  const raw=localStorage.getItem(playerStatsKey(name));
  if(raw){
   const p=JSON.parse(raw);
   state.wins=Number(p.wins)||0;state.played=Number(p.played)||0;state.streak=Number(p.streak)||0;state.maxStreak=Number(p.maxStreak)||0;
   state.dist=Array.isArray(p.dist)?p.dist:[0,0,0,0,0,0];
  }
  // Always restore both identity keys, not only when creating a new stats record.
  localStorage.setItem(LAST_PLAYER_KEY,name);
  localStorage.setItem('mathvoroDisplayName',name);
  const code=localStorage.getItem('mathvoroPlayerCode')||readPlayerCookie('mv_player_code')||'';
  if(code&&!localStorage.getItem('mathvoroPlayerCode'))localStorage.setItem('mathvoroPlayerCode',code);
 }catch(e){console.warn('Player profile restore failed',e)}
 return name;
}
function leaderboardMessage(text){const el=$('#leaderboardStatus');if(el)el.textContent=text}
function renderLeaderboard(rows){
 const list=$('#leaderboardList');if(!list)return;list.innerHTML='';
 if(!rows||!rows.length){leaderboardMessage('لا توجد نتائج مسجلة حتى الآن.');return}
 leaderboardMessage('');
 rows.forEach((item,index)=>{
  const rowEl=document.createElement('div');rowEl.className='leader-row';
  const rank=document.createElement('span');rank.className='leader-rank';rank.textContent=item.rank??index+1;
  const name=document.createElement('span');name.className='leader-name';name.textContent=item.display_name||(window.mathvoroTranslate?window.mathvoroTranslate('لاعب',window.mathvoroLanguage||'en'):'Player');
  const details=document.createElement('div');details.className='leader-metrics';
  const points=Number(item.points)||0, wins=Number(item.wins)||0;
  const attempts=item.avg_attempts==null?'—':Number(item.avg_attempts).toFixed(1);
  const seconds=Number(item.avg_time_seconds)||0;
  const locale=window.mathvoroLanguage||document.documentElement.lang||'ar';
   const timeUnits={
    ar:{min:'د',sec:'ث'},en:{min:'min',sec:'s'},es:{min:'min',sec:'s'},fr:{min:'min',sec:'s'},de:{min:'Min.',sec:'Sek.'},pt:{min:'min',sec:'s'},tr:{min:'dk',sec:'sn'},hi:{min:'मि.',sec:'से.',},id:{min:'mnt',sec:'dtk'},ja:{min:'分',sec:'秒'}
   };
   const unit=timeUnits[locale]||timeUnits.en;
   const mins=Math.floor(seconds/60),secs=seconds%60;
   const time=mins>0?mins+' '+unit.min+' '+String(secs).padStart(2,'0')+' '+unit.sec:seconds+' '+unit.sec;
  const translate=window.mathvoroTranslate||((value)=>value);const metrics=[['النقاط',points,'points'],['الانتصارات',wins,''],['متوسط المحاولات',attempts,''],['متوسط الوقت',time,'']];
  metrics.forEach(([label,value,kind])=>{
   const metric=document.createElement('div');metric.className='leader-metric'+(kind?' '+kind:'');
   const number=document.createElement('strong');number.textContent=value;if(kind===''&&label==='متوسط الوقت'){number.dir='ltr';number.style.unicodeBidi='isolate';}
   const caption=document.createElement('span');caption.textContent=translate(label,locale);
   metric.append(number,caption);details.append(metric);
  });
  rowEl.append(rank,name,details);list.append(rowEl);
 });
}
async function loadLeaderboard(){
 const viewName=leaderboardMode==='all_time'?'leaderboard_all_time_v2':leaderboardMode==='weekly'?'leaderboard_weekly_v2':'leaderboard_daily_v2';
 leaderboardMessage('جارٍ تحميل المتصدرين...');
 let timer;
 try{
  const url=SUPABASE_URL+'/rest/v1/'+viewName+'?select=display_name,wins,points,avg_attempts,avg_time_seconds&order=points.desc,wins.desc,avg_time_seconds.asc&limit=10';
  const request=fetch(url,{method:'GET',headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+SUPABASE_KEY,'Accept':'application/json'}});
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('انتهت مهلة الاتصال بعد 10 ثوانٍ')),10000)});
  const response=await Promise.race([request,timeout]);
  if(!response.ok){
   const detail=await response.text();
   throw new Error('Supabase HTTP '+response.status+': '+detail.slice(0,220));
  }
  const data=await response.json();
  renderLeaderboard(Array.isArray(data)?data:[]);
 }catch(error){
  console.error('Leaderboard load failed:',error);
  leaderboardMessage(error.message?.includes('مهلة')?'الاتصال بـ Supabase تأخر أكثر من 10 ثوانٍ. اضغط تحديث وحاول مرة أخرى.':'تعذر تحميل المتصدرين: '+(error.message||'خطأ غير معروف'));
 }finally{clearTimeout(timer)}
}
async function getLeaderboardSession(){
 const key='mathvoroAuthSession';
 let session=null;
 try{session=JSON.parse(localStorage.getItem(key)||'null')}catch{}
 if(!session)session=await readPlayerSessionBackup();
 if(!session){const refreshToken=readPlayerCookie('mv_refresh');if(refreshToken)session={refresh_token:refreshToken};}
 if(session?.access_token&&session?.refresh_token&&session.expires_at>Date.now()/1000+60)return session;
 if(session?.refresh_token){
  const refreshed=await fetch(SUPABASE_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{'apikey':SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token})});
  if(refreshed.ok){
   const data=await refreshed.json();
   data.expires_at=Math.floor(Date.now()/1000)+(data.expires_in||3600);
   localStorage.setItem(key,JSON.stringify(data));
   try{await savePlayerSessionBackup(data)}catch(e){console.warn('Session backup unavailable',e)}
   persistPlayerIdentity(data,localStorage.getItem('mathvoroDisplayName')||'');
   localStorage.setItem('mathvoroPlayerCode',data.user.id.slice(0,8).toUpperCase());
   return data;
  }
  throw new Error('تعذر استعادة جلسة اللاعب الحالية. لم ننشئ حسابًا جديدًا حتى لا يتغير رمزك.');
 }
 if(session)throw new Error('بيانات جلسة اللاعب غير مكتملة. لم ننشئ حسابًا جديدًا حتى لا يتغير رمزك.');
 const response=await fetch(SUPABASE_URL+'/auth/v1/signup',{method:'POST',headers:{'apikey':SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({data:{}})});
 const data=await response.json();
 if(!response.ok||!data.access_token||!data.user?.id)throw new Error(data.msg||data.message||data.error_description||'تعذر إنشاء دخول مجهول في Supabase');
 data.expires_at=Math.floor(Date.now()/1000)+(data.expires_in||3600);
 localStorage.setItem(key,JSON.stringify(data));
 try{await savePlayerSessionBackup(data)}catch(e){console.warn('Session backup unavailable',e)}
 persistPlayerIdentity(data,localStorage.getItem('mathvoroDisplayName')||'');
 return data;
}
async function ensureLeaderboardUser(displayName){
 const session=await getLeaderboardSession();
 const response=await fetch(SUPABASE_URL+'/rest/v1/player_profiles?on_conflict=user_id',{
  method:'POST',
  headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json','Prefer':'resolution=merge-duplicates,return=minimal'},
  body:JSON.stringify({user_id:session.user.id,display_name:displayName})
 });
 if(!response.ok){const detail=await response.text();throw new Error('حفظ الاسم: '+detail.slice(0,240))}
 localStorage.setItem('mathvoroDisplayName',displayName);
 localStorage.setItem(LAST_PLAYER_KEY,displayName);
 saveNamedPlayerStats(displayName);
 persistPlayerIdentity(session,displayName);
 localStorage.setItem('mathvoroPlayerCode',session.user.id.slice(0,8).toUpperCase());
 try{
  await fetch(SUPABASE_URL+'/auth/v1/user',{
   method:'PUT',
   headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},
   body:JSON.stringify({data:{display_name:displayName}})
  });
 }catch(error){console.warn('Could not save player name to auth profile:',error)}
 return {userId:session.user.id,accessToken:session.access_token};
}
async function restoreLeaderboardName(){
 let localName=localStorage.getItem('mathvoroDisplayName')||readPlayerCookie('mv_player_name')||'';
 try{
  let savedSession=null;
  try{savedSession=JSON.parse(localStorage.getItem('mathvoroAuthSession')||'null')}catch{}
  if(!savedSession)savedSession=await readPlayerSessionBackup();
  if(!savedSession){const refreshToken=readPlayerCookie('mv_refresh');if(refreshToken)savedSession={refresh_token:refreshToken};}
  if(!savedSession){renderPlayerProfile();return localName;}
  if(savedSession.refresh_token&&!savedSession.access_token){const restored=await fetch(SUPABASE_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{'apikey':SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:savedSession.refresh_token})});if(!restored.ok)throw new Error('تعذر استعادة جلسة اللاعب من النسخة الاحتياطية.');savedSession=await restored.json();savedSession.expires_at=Math.floor(Date.now()/1000)+(savedSession.expires_in||3600);}
  localStorage.setItem('mathvoroAuthSession',JSON.stringify(savedSession));
  const session=await getLeaderboardSession();
  localStorage.setItem('mathvoroPlayerCode',session.user.id.slice(0,8).toUpperCase());
  try{await savePlayerSessionBackup(session)}catch(e){console.warn('Session backup unavailable',e)}
  persistPlayerIdentity(session,localName);
  const metadataName=session.user.user_metadata?.display_name;
  if(!localName&&typeof metadataName==='string'&&metadataName.trim())localName=metadataName.trim();
  if(!localName){
   const response=await fetch(SUPABASE_URL+'/rest/v1/player_profiles?select=display_name&user_id=eq.'+encodeURIComponent(session.user.id)+'&limit=1',{
    method:'GET',headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+session.access_token,'Accept':'application/json'}
   });
   if(!response.ok)throw new Error('تعذر قراءة ملف اللاعب من قاعدة البيانات (HTTP '+response.status+').');
   const rows=await response.json();
   const savedName=rows?.[0]?.display_name;
   if(typeof savedName==='string'&&savedName.trim())localName=savedName.trim();
  }
  if(localName){
   localStorage.setItem('mathvoroDisplayName',localName);
   persistPlayerIdentity(session,localName);
   try{await fetch(SUPABASE_URL+'/auth/v1/user',{method:'PUT',headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({data:{display_name:localName}})})}catch{}
  }
  const winsResponse=await fetch(SUPABASE_URL+'/rest/v1/player_wins?select=user_id&user_id=eq.'+encodeURIComponent(session.user.id),{
   method:'HEAD',headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+session.access_token,'Prefer':'count=exact','Range':'0-0'}
  });
  if(winsResponse.ok){
   const range=winsResponse.headers.get('content-range')||'';
   const total=range.split('/')[1];
   if(total&&total!=='*')profileRemoteWins=Number(total)||0;
  }
 }catch(error){
  console.warn('Could not restore leaderboard name:',error);
  leaderboardMessage('تعذر استرجاع ملف اللاعب: '+(error.message||'تحقق من اتصال قاعدة البيانات'));
 }
 return localName;
}
function renderPlayerProfile(){
 const name=localStorage.getItem(LAST_PLAYER_KEY)||localStorage.getItem('mathvoroDisplayName')||readPlayerCookie('mv_player_name')||'لاعب';
 let session=null;
 try{session=JSON.parse(localStorage.getItem('mathvoroAuthSession')||'null')}catch{}
 const nameEl=$('#profileName'),idEl=$('#profileId'),winsEl=$('#profileWins'),avatar=$('.profile-avatar');
 if(nameEl)nameEl.textContent=name||'لم تسجل اسمك بعد';
 const playerCode=session?.user?.id?session.user.id.slice(0,8).toUpperCase():(localStorage.getItem('mathvoroPlayerCode')||readPlayerCookie('mv_player_code')||'');
 if(idEl){const locale=window.mathvoroLanguage||document.documentElement.lang||'ar';const translate=window.mathvoroTranslate||((value)=>value);idEl.innerHTML=playerCode?translate('رمز اللاعب:',locale)+'<br><span class="player-code" dir="ltr">'+playerCode+'</span>':translate('سيظهر رمز اللاعب بعد تسجيل أول فوز',locale)}
 if(winsEl)winsEl.textContent=String(profileRemoteWins===null?(state.wins||0):profileRemoteWins);
 if(avatar)avatar.textContent=name?name.trim().charAt(0).toUpperCase():'M';
}
window.mathvoroEditProfile=async function(){
 const current=localStorage.getItem(LAST_PLAYER_KEY)||localStorage.getItem('mathvoroDisplayName')||'';
 const entered=prompt('اكتب اسم اللاعب الجديد (من 2 إلى 20 حرفًا):',current);
 if(entered===null)return;
 const displayName=entered.trim().slice(0,20);
 if(displayName.length<2){alert('الاسم يجب أن يكون حرفين على الأقل.');return}
 try{
  const auth=await ensureLeaderboardUser(displayName);
  localStorage.setItem('mathvoroDisplayName',displayName);
  localStorage.setItem(LAST_PLAYER_KEY,displayName);
  saveNamedPlayerStats(displayName);
  renderPlayerProfile();
  leaderboardMessage('تم تحديث اسم اللاعب بنجاح.');
 }catch(error){
  leaderboardMessage('تعذر تحديث الاسم: '+(error.message||'خطأ غير معروف'));
 }
};
async function recordChallengePoints(challengeMode,challengeDate,challengeKey){
 try{
  const session=await getLeaderboardSession();
  const displayName=(localStorage.getItem(LAST_PLAYER_KEY)||localStorage.getItem('mathvoroDisplayName')||readPlayerCookie('mv_player_name')||'').trim();
  if(displayName)await ensureLeaderboardUser(displayName);
  const response=await fetch(SUPABASE_URL+'/rest/v1/rpc/record_mathvoro_challenge',{
   method:'POST',
   headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},
   body:JSON.stringify({p_mode:challengeMode,p_challenge_date:challengeDate,p_challenge_key:challengeKey})
  });
  if(!response.ok){const detail=await response.text();throw new Error(detail.slice(0,220))}
  const recorded=await response.json();
  const feedback=$('#challengePointsFeedback');
  if(recorded&&feedback){const points=challengeMode==='daily'?10:challengeMode==='genius'?15:5;feedback.textContent='أحسنت! حصلت على '+points+' نقاط في هذا التحدي.'}
  await loadChallengeLeaderboard();
 }catch(error){console.warn('Challenge score save failed:',error)}
}
async function loadChallengeLeaderboard(){
 const list=$('#challengeLeaderboardList');if(!list)return;
 const status=$('#challengeLeaderboardStatus');
 if(status)status.textContent='جارٍ تحميل منافسة التحديات...';
 try{
  const response=await fetch(SUPABASE_URL+'/rest/v1/leaderboard_challenges_v1?select=display_name,daily_solved,genius_solved,quick_solved,total_points&order=total_points.desc,daily_solved.desc&limit=10',{
   headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+SUPABASE_KEY,'Accept':'application/json'}
  });
  if(!response.ok)throw new Error('HTTP '+response.status);
  const rows=await response.json();list.innerHTML='';
  if(!rows.length){if(status)status.textContent='لا توجد تحديات محلولة مسجلة حتى الآن.';return}
  if(status)status.textContent='';
  rows.forEach((item,index)=>{
   const line=document.createElement('div');line.className='challenge-rank-row';
   const rank=document.createElement('b');rank.className='challenge-rank-number';rank.textContent=String(index+1);
   const name=document.createElement('strong');name.className='challenge-rank-name';name.textContent=item.display_name||'لاعب';
   const stats=document.createElement('div');stats.className='challenge-rank-stats';
   [[item.daily_solved,'☀️','يومي','daily'],[item.genius_solved,'♛','عباقرة','genius'],[item.quick_solved,'⚡','سريع','quick']].forEach(([value,icon,label,kind])=>{const part=document.createElement('span');part.className='challenge-stat '+kind;part.title=label;part.setAttribute('aria-label',label+' '+Number(value||0));const symbol=document.createElement('i');symbol.textContent=icon;symbol.setAttribute('aria-hidden','true');const count=document.createElement('b');count.textContent=Number(value||0);part.append(symbol,count);stats.append(part)});
   const total=document.createElement('b');total.className='challenge-rank-total';const locale=window.mathvoroLanguage||document.documentElement.lang||'ar';const translate=window.mathvoroTranslate||((value)=>value);total.textContent=Number(item.total_points||0).toLocaleString(locale)+' '+translate('نقاط',locale);
   line.append(rank,name,stats,total);list.append(line);
  });
 }catch(error){console.warn('Challenge leaderboard load failed:',error);if(status)status.textContent='تعذر تحميل منافسة التحديات. اضغط تحديث.'}
}
window.mathvoroChallengeRefresh=loadChallengeLeaderboard;
async function recordLeaderboardWin(winMode=mode,winDate=dateKey,attempts=6,elapsedSeconds=0,points=0){
 if(winDate!==localDate)return;
 try{
  let displayName=await restoreLeaderboardName();
  if(!displayName){
   displayName=prompt('اختر اسمًا يظهر في قائمة المتصدرين (من 2 إلى 20 حرفًا):')||'لاعب';
   displayName=displayName.trim().slice(0,20);
   if(displayName.length<2)displayName='لاعب';
   localStorage.setItem('mathvoroDisplayName',displayName);
   localStorage.setItem(LAST_PLAYER_KEY,displayName);
   saveNamedPlayerStats(displayName);
  }
  const auth=await ensureLeaderboardUser(displayName);
  const response=await fetch(SUPABASE_URL+'/rest/v1/player_wins',{
   method:'POST',
   headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+auth.accessToken,'Content-Type':'application/json','Prefer':'return=minimal'},
   body:JSON.stringify({user_id:auth.userId,puzzle_date:winDate,mode:winMode,attempts,elapsed_seconds:elapsedSeconds,points})
  });
  if(!response.ok){
   const detail=await response.text();
   if(response.status!==409&&!detail.includes('23505'))throw new Error('حفظ الفوز: '+detail.slice(0,240));
  }
  leaderboardMessage('تم إرسال فوزك إلى المتصدرين. جارٍ تحديث القائمة...');
  await loadLeaderboard();
  renderPlayerProfile();
 }catch(error){
  console.error('Leaderboard win save failed:',error);
  leaderboardMessage('تعذر تسجيل الفوز: '+(error.message||'خطأ غير معروف'));
 }
}

window.mathvoroSyncDailyWin=async function(){
 const dailyTarget=equations.daily[hash(localDate+'daily')%equations.daily.length];
 const dailyGame=state.games[localDate+'daily'];
 if(!dailyGame?.guesses?.includes(dailyTarget)){
  leaderboardMessage('لم نعثر على فوز يومي محفوظ لهذا اليوم على هذا المتصفح.');
  return;
 }
 leaderboardMode='daily';
 $('.leader-tab').forEach(tab=>{
  const active=tab.dataset.board==='daily';
  tab.classList.toggle('active',active);
  tab.setAttribute('aria-selected',String(active));
 });
 leaderboardMessage('جارٍ مزامنة فوزك اليومي مع المتصدرين...');
 const attempts=dailyGame.guesses.length;
 const elapsedSeconds=Math.max(0,Math.floor((Date.now()-(dailyGame.startedAt||Date.now()))/1000));
 const points=Math.max(10,100-Math.max(0,attempts-1)*10-Math.min(30,Math.floor(elapsedSeconds/10)));
 await recordLeaderboardWin('daily',localDate,attempts,elapsedSeconds,points);
};

window.mathvoroLeaderboard=function(modeName){
 leaderboardMode=modeName==='weekly'?'weekly':modeName==='all_time'?'all_time':'daily';
 $('.leader-tab').forEach(tab=>{
  const active=tab.dataset.board===leaderboardMode;
  tab.classList.toggle('active',active);
  tab.setAttribute('aria-selected',String(active));
 });
 leaderboardMessage('جارٍ تحميل '+(leaderboardMode==='daily'?'نتائج اليوم':leaderboardMode==='weekly'?'النتائج الأسبوعية':'النتائج الإجمالية')+'...');
 loadLeaderboard();
};
window.mathvoroLeaderboardRefresh=function(){
 leaderboardMessage('جارٍ تحديث قائمة المتصدرين...');
 loadLeaderboard();
};
async function setupLeaderboard(){
 leaderboardMessage('جارٍ تجهيز خدمة المتصدرين...');
 try{
  let library;
  try{
   library=await import('https://esm.sh/@supabase/supabase-js@2');
  }catch(firstError){
   library=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  }
  if(typeof library.createClient!=='function')throw new Error('تعذر تحميل دالة الاتصال');
  sb=library.createClient(SUPABASE_URL,SUPABASE_KEY);
  loadLeaderboard();
 }catch(error){
  console.error('Supabase library loading failed:',error);
  leaderboardMessage('تعذر تحميل مكتبة الاتصال. حدّث الصفحة أو جرّب بعد قليل.');
 }
}


/* Safe local achievements and daily reward: independent from puzzle/leaderboard logic. */
const mvFeatureText={
 ar:{daily:"مكافأة اليوم",claim:"احصل على 10 نجوم",claimed:"استلمت مكافأة اليوم",stars:"نجومك",achievements:"إنجازاتك",unlocked:"مكتمل",locked:"لم يكتمل",progress:"التقدم",items:[["أول خطوة","أكمل أول جولة"],["أول انتصار","اربح أول لغز"],["جامع الانتصارات","اربح 5 ألغاز"],["بطل الأرقام","اربح 10 ألغاز"],["مواظب","حقق سلسلة من 3 انتصارات"],["أسطورة MathVoro","حقق سلسلة من 7 انتصارات"],["محب التحدي","أكمل 25 جولة"]]},
 en:{daily:"Daily reward",claim:"Claim 10 stars",claimed:"Today's reward claimed",stars:"Your stars",achievements:"Your achievements",unlocked:"Unlocked",locked:"Locked",progress:"Progress",items:[["First step","Complete your first game"],["First victory","Win your first puzzle"],["Win collector","Win 5 puzzles"],["Number champion","Win 10 puzzles"],["On a streak","Reach a 3-win streak"],["MathVoro legend","Reach a 7-win streak"],["Puzzle lover","Complete 25 games"]]},
 es:{daily:"Recompensa diaria",claim:"Obtener 10 estrellas",claimed:"Recompensa de hoy reclamada",stars:"Tus estrellas",achievements:"Tus logros",unlocked:"Desbloqueado",locked:"Bloqueado",progress:"Progreso",items:[["Primer paso","Completa tu primera partida"],["Primera victoria","Gana tu primer reto"],["Coleccionista","Gana 5 retos"],["Campeón numérico","Gana 10 retos"],["En racha","Logra 3 victorias seguidas"],["Leyenda MathVoro","Logra 7 victorias seguidas"],["Amante de los retos","Completa 25 partidas"]]},
 fr:{daily:"Récompense quotidienne",claim:"Obtenir 10 étoiles",claimed:"Récompense du jour récupérée",stars:"Vos étoiles",achievements:"Vos succès",unlocked:"Débloqué",locked:"Verrouillé",progress:"Progression",items:[["Premier pas","Terminez une première partie"],["Première victoire","Gagnez votre premier puzzle"],["Collectionneur","Gagnez 5 puzzles"],["Champion des nombres","Gagnez 10 puzzles"],["Série en cours","Atteignez 3 victoires d'affilée"],["Légende MathVoro","Atteignez 7 victoires d'affilée"],["Passionné","Terminez 25 parties"]]},
 de:{daily:"Tagesbelohnung",claim:"10 Sterne abholen",claimed:"Heutige Belohnung abgeholt",stars:"Deine Sterne",achievements:"Deine Erfolge",unlocked:"Freigeschaltet",locked:"Gesperrt",progress:"Fortschritt",items:[["Erster Schritt","Schließe dein erstes Spiel ab"],["Erster Sieg","Gewinne dein erstes Rätsel"],["Siegesammler","Gewinne 5 Rätsel"],["Zahlenchampion","Gewinne 10 Rätsel"],["Siegesserie","Erreiche 3 Siege in Folge"],["MathVoro-Legende","Erreiche 7 Siege in Folge"],["Rätselfan","Schließe 25 Spiele ab"]]},
 pt:{daily:"Recompensa diária",claim:"Resgatar 10 estrelas",claimed:"Recompensa de hoje resgatada",stars:"Suas estrelas",achievements:"Suas conquistas",unlocked:"Desbloqueado",locked:"Bloqueado",progress:"Progresso",items:[["Primeiro passo","Complete sua primeira partida"],["Primeira vitória","Vença seu primeiro desafio"],["Colecionador","Vença 5 desafios"],["Campeão dos números","Vença 10 desafios"],["Em sequência","Alcance 3 vitórias seguidas"],["Lenda MathVoro","Alcance 7 vitórias seguidas"],["Fã de desafios","Complete 25 partidas"]]},
 tr:{daily:"Günlük ödül",claim:"10 yıldız al",claimed:"Bugünün ödülü alındı",stars:"Yıldızların",achievements:"Başarıların",unlocked:"Açıldı",locked:"Kilitli",progress:"İlerleme",items:[["İlk adım","İlk oyununu tamamla"],["İlk zafer","İlk bulmacanı kazan"],["Zafer koleksiyoncusu","5 bulmaca kazan"],["Sayı şampiyonu","10 bulmaca kazan"],["Seri yakala","Arka arkaya 3 zafer kazan"],["MathVoro efsanesi","Arka arkaya 7 zafer kazan"],["Bulmaca tutkunu","25 oyun tamamla"]]},
 hi:{daily:"दैनिक इनाम",claim:"10 सितारे प्राप्त करें",claimed:"आज का इनाम ले लिया गया",stars:"आपके सितारे",achievements:"आपकी उपलब्धियाँ",unlocked:"अनलॉक",locked:"लॉक",progress:"प्रगति",items:[["पहला कदम","अपना पहला गेम पूरा करें"],["पहली जीत","अपनी पहली पहेली जीतें"],["जीत संग्रहकर्ता","5 पहेलियाँ जीतें"],["अंक चैंपियन","10 पहेलियाँ जीतें"],["लगातार जीत","लगातार 3 जीत हासिल करें"],["MathVoro लीजेंड","लगातार 7 जीत हासिल करें"],["पहेली प्रेमी","25 गेम पूरे करें"]]},
 id:{daily:"Hadiah harian",claim:"Klaim 10 bintang",claimed:"Hadiah hari ini sudah diklaim",stars:"Bintangmu",achievements:"Pencapaianmu",unlocked:"Terbuka",locked:"Terkunci",progress:"Progres",items:[["Langkah pertama","Selesaikan permainan pertama"],["Kemenangan pertama","Menangkan teka-teki pertama"],["Pengumpul kemenangan","Menangkan 5 teka-teki"],["Juara angka","Menangkan 10 teka-teki"],["Beruntun","Raih 3 kemenangan beruntun"],["Legenda MathVoro","Raih 7 kemenangan beruntun"],["Pecinta teka-teki","Selesaikan 25 permainan"]]},
 ja:{daily:"デイリー報酬",claim:"星を10個受け取る",claimed:"今日の報酬を受け取りました",stars:"所持スター",achievements:"実績",unlocked:"解除済み",locked:"未解除",progress:"進行状況",items:[["最初の一歩","初めてゲームを完了"],["初勝利","初めてパズルに勝利"],["勝利コレクター","パズルで5勝"],["数字のチャンピオン","パズルで10勝"],["連勝中","3連勝を達成"],["MathVoroの伝説","7連勝を達成"],["パズル好き","25ゲームを完了"]]}
};
function renderMathVoroExtras(){
 const locale=window.mathvoroLanguage||document.documentElement.lang||'ar';
 const t=mvFeatureText[locale]||mvFeatureText.en;
 const stars=Number(localStorage.getItem('mathvoro_bonus_stars')||0);
 const claimed=localStorage.getItem('mathvoro_bonus_date')===localDate;
 const rewardStatus=$('#dailyRewardStatus'),claimButton=$('#claimDailyReward'),starsEl=$('#bonusStars');
 if(starsEl)starsEl.textContent=String(stars);
 if(rewardStatus)rewardStatus.textContent=claimed?t.claimed:t.daily;
 if(claimButton){claimButton.textContent=claimed?t.claim:t.claim;claimButton.disabled=claimed;claimButton.classList.toggle('claimed',claimed);claimButton.textContent=claimed?t.claimed:t.claim}
 const played=Number(state.played)||0,wins=Number(state.wins)||0,streak=Number(state.maxStreak)||0;
 const checks=[played>=1,wins>=1,wins>=5,wins>=10,streak>=3,streak>=7,played>=25];
 const values=[played,wins,wins,wins,streak,streak,played],targets=[1,1,5,10,3,7,25];
 const list=$('#achievementList');if(!list)return;
 list.innerHTML='';
 t.items.forEach((item,i)=>{
  const card=document.createElement('article');card.className='achievement-card'+(checks[i]?' unlocked':'');
  const icon=document.createElement('span');icon.className='achievement-icon';icon.textContent=['🚀','🏆','🥉','🥇','🔥','👑','🧩'][i];
  const copy=document.createElement('div');copy.className='achievement-copy';
  const title=document.createElement('strong');title.textContent=item[0];
  const desc=document.createElement('span');desc.textContent=item[1];
  const progress=document.createElement('small');progress.textContent=checks[i]?t.unlocked:t.progress+' '+Math.min(values[i],targets[i])+'/'+targets[i];
  copy.append(title,desc,progress);card.append(icon,copy);list.append(card);
 });
 const title=$('#dailyRewardTitle'),starsLabel=$('#bonusStarsLabel'),achTitle=$('#achievementsTitle');
 if(title)title.textContent=t.daily;if(starsLabel)starsLabel.textContent=t.stars;if(achTitle)achTitle.textContent=t.achievements;
}
const dailyRewardButton=$('#claimDailyReward');
if(dailyRewardButton)dailyRewardButton.addEventListener('click',()=>{
 if(localStorage.getItem('mathvoro_bonus_date')===localDate)return;
 const total=(Number(localStorage.getItem('mathvoro_bonus_stars')||0)||0)+10;
 localStorage.setItem('mathvoro_bonus_stars',String(total));
 localStorage.setItem('mathvoro_bonus_date',localDate);
 renderMathVoroExtras();
});


/* Local-only progression: no purchases, no changes to leaderboard scoring. */
const mvProgressText={
 ar:{title:"رحلتك في MathVoro",subtitle:"تقدمك ومهامك اليومية وسجل آخر جولاتك",level:"المستوى",next:"XP للمستوى التالي",missions:"مهام اليوم",missionsSub:"أنجز المهام لتحصل على نجوم مجانية",history:"آخر الجولات",historySub:"سجل نتائجك الأخيرة على هذا الجهاز",play:"أكمل جولة",win:"اربح جولة",three:"أكمل 3 جولات",done:"مكتملة",empty:"لا توجد جولات مسجلة بعد",won:"فوز",lost:"لم تفز",hint:"تلميح (اللعب الحر)",hintOnly:"التلميحات متاحة في اللعب الحر فقط",hintUsed:"استخدمت تلميح هذه الجولة",hintText:"ابدأ بهذا الرمز: "},
 en:{title:"Your MathVoro journey",subtitle:"Your progress, daily missions and recent games",level:"Level",next:"XP to next level",missions:"Daily missions",missionsSub:"Complete missions to earn free stars",history:"Recent games",historySub:"Your latest results on this device",play:"Complete a game",win:"Win a game",three:"Complete 3 games",done:"Completed",empty:"No games recorded yet",won:"Won",lost:"Not solved",hint:"Hint (practice only)",hintOnly:"Hints are available in practice mode only",hintUsed:"You already used this round's hint",hintText:"Start with this symbol: "},
 es:{title:"Tu recorrido en MathVoro",subtitle:"Progreso, misiones diarias y partidas recientes",level:"Nivel",next:"XP para el siguiente nivel",missions:"Misiones diarias",missionsSub:"Completa misiones y gana estrellas gratis",history:"Partidas recientes",historySub:"Tus últimos resultados en este dispositivo",play:"Completa una partida",win:"Gana una partida",three:"Completa 3 partidas",done:"Completada",empty:"Aún no hay partidas",won:"Victoria",lost:"No resuelto",hint:"Pista (solo práctica)",hintOnly:"Las pistas solo están disponibles en práctica",hintUsed:"Ya usaste la pista de esta ronda",hintText:"Empieza con este símbolo: "},
 fr:{title:"Votre parcours MathVoro",subtitle:"Progression, missions quotidiennes et parties récentes",level:"Niveau",next:"XP avant le niveau suivant",missions:"Missions du jour",missionsSub:"Terminez des missions pour gagner des étoiles",history:"Parties récentes",historySub:"Vos derniers résultats sur cet appareil",play:"Terminer une partie",win:"Gagner une partie",three:"Terminer 3 parties",done:"Terminée",empty:"Aucune partie enregistrée",won:"Victoire",lost:"Non résolu",hint:"Indice (entraînement)",hintOnly:"Les indices sont réservés au mode entraînement",hintUsed:"Indice déjà utilisé pour cette manche",hintText:"Commencez par ce symbole : "},
 de:{title:"Dein MathVoro-Weg",subtitle:"Fortschritt, Tagesaufgaben und letzte Spiele",level:"Level",next:"XP bis zum nächsten Level",missions:"Tagesaufgaben",missionsSub:"Erledige Aufgaben und verdiene kostenlose Sterne",history:"Letzte Spiele",historySub:"Deine letzten Ergebnisse auf diesem Gerät",play:"Spiel abschließen",win:"Spiel gewinnen",three:"3 Spiele abschließen",done:"Erledigt",empty:"Noch keine Spiele gespeichert",won:"Gewonnen",lost:"Nicht gelöst",hint:"Tipp (nur Übung)",hintOnly:"Tipps gibt es nur im Übungsmodus",hintUsed:"Tipp für diese Runde bereits genutzt",hintText:"Beginne mit diesem Zeichen: "},
 pt:{title:"Sua jornada no MathVoro",subtitle:"Progresso, missões diárias e partidas recentes",level:"Nível",next:"XP para o próximo nível",missions:"Missões diárias",missionsSub:"Complete missões e ganhe estrelas grátis",history:"Partidas recentes",historySub:"Seus últimos resultados neste dispositivo",play:"Complete uma partida",win:"Vença uma partida",three:"Complete 3 partidas",done:"Concluída",empty:"Nenhuma partida registrada",won:"Vitória",lost:"Não resolvido",hint:"Dica (apenas prática)",hintOnly:"Dicas disponíveis apenas no modo prática",hintUsed:"Você já usou a dica desta rodada",hintText:"Comece com este símbolo: "},
 tr:{title:"MathVoro yolculuğun",subtitle:"İlerlemen, günlük görevlerin ve son oyunların",level:"Seviye",next:"Sonraki seviye için XP",missions:"Günlük görevler",missionsSub:"Görevleri tamamla, ücretsiz yıldız kazan",history:"Son oyunlar",historySub:"Bu cihazdaki son sonuçların",play:"Bir oyunu tamamla",win:"Bir oyun kazan",three:"3 oyun tamamla",done:"Tamamlandı",empty:"Henüz oyun kaydı yok",won:"Kazandı",lost:"Çözülemedi",hint:"İpucu (yalnızca pratik)",hintOnly:"İpuçları yalnızca pratik modunda kullanılabilir",hintUsed:"Bu turda ipucu zaten kullanıldı",hintText:"Bu sembolle başla: "},
 hi:{title:"आपकी MathVoro यात्रा",subtitle:"प्रगति, दैनिक मिशन और हाल के गेम",level:"स्तर",next:"अगले स्तर के लिए XP",missions:"दैनिक मिशन",missionsSub:"मिशन पूरे करें और मुफ्त सितारे पाएं",history:"हाल के गेम",historySub:"इस डिवाइस पर आपके हाल के परिणाम",play:"एक गेम पूरा करें",win:"एक गेम जीतें",three:"3 गेम पूरे करें",done:"पूरा",empty:"अभी कोई गेम दर्ज नहीं है",won:"जीत",lost:"हल नहीं हुआ",hint:"संकेत (केवल अभ्यास)",hintOnly:"संकेत केवल अभ्यास मोड में उपलब्ध हैं",hintUsed:"इस राउंड का संकेत पहले ही इस्तेमाल हुआ",hintText:"इस चिह्न से शुरू करें: "},
 id:{title:"Perjalanan MathVoro",subtitle:"Progres, misi harian, dan permainan terbaru",level:"Level",next:"XP menuju level berikutnya",missions:"Misi harian",missionsSub:"Selesaikan misi untuk mendapat bintang gratis",history:"Permainan terbaru",historySub:"Hasil terakhirmu di perangkat ini",play:"Selesaikan permainan",win:"Menangkan permainan",three:"Selesaikan 3 permainan",done:"Selesai",empty:"Belum ada permainan tercatat",won:"Menang",lost:"Belum terpecahkan",hint:"Petunjuk (hanya latihan)",hintOnly:"Petunjuk hanya tersedia dalam mode latihan",hintUsed:"Petunjuk ronde ini sudah digunakan",hintText:"Mulai dengan simbol ini: "},
 ja:{title:"MathVoroの歩み",subtitle:"進捗、デイリーミッション、最近のゲーム",level:"レベル",next:"次のレベルまでのXP",missions:"デイリーミッション",missionsSub:"ミッションを達成して無料スターを獲得",history:"最近のゲーム",historySub:"この端末での最近の結果",play:"ゲームを完了",win:"ゲームに勝利",three:"3ゲームを完了",done:"完了",empty:"記録されたゲームはありません",won:"勝利",lost:"未解決",hint:"ヒント（練習のみ）",hintOnly:"ヒントは練習モードのみ利用できます",hintUsed:"このラウンドのヒントは使用済みです",hintText:"この記号から始めましょう: "}
};
function readProgress(){try{return JSON.parse(localStorage.getItem('mathvoro_progress_v1')||'{}')||{}}catch{return {}}}
function writeProgress(p){try{localStorage.setItem('mathvoro_progress_v1',JSON.stringify(p))}catch(error){console.warn('Progress save failed',error)}}
function freshDaily(p){if(p.day!==localDate){p.day=localDate;p.daily={played:0,wins:0,rewarded:[]}}if(!p.daily)p.daily={played:0,wins:0,rewarded:[]};return p}
function recordMathVoroProgress(won,gameMode,attemptCount){
 const p=freshDaily(readProgress());p.xp=(Number(p.xp)||0)+20+(won?20:0);p.totalPlayed=(Number(p.totalPlayed)||0)+1;p.totalWins=(Number(p.totalWins)||0)+(won?1:0);
 p.daily.played++;if(won)p.daily.wins++;
 p.history=Array.isArray(p.history)?p.history:[];p.history.unshift({date:localDate,mode:gameMode,won:!!won,attempts:attemptCount,xp:20+(won?20:0)});p.history=p.history.slice(0,8);
 const missions=[{id:'play',count:1,reward:5},{id:'win',count:1,reward:8},{id:'three',count:3,reward:10}];
 missions.forEach(m=>{const value=m.id==='play'?p.daily.played:m.id==='win'?p.daily.wins:p.daily.played;if(value>=m.count&&!p.daily.rewarded.includes(m.id)){p.daily.rewarded.push(m.id);localStorage.setItem('mathvoro_bonus_stars',String((Number(localStorage.getItem('mathvoro_bonus_stars')||0)||0)+m.reward))}});
 writeProgress(p);renderMathVoroProgress();
}
function renderMathVoroProgress(){
 const root=$('#progressHub');if(!root)return;const locale=window.mathvoroLanguage||document.documentElement.lang||'ar',t=mvProgressText[locale]||mvProgressText.en,p=freshDaily(readProgress()),xp=Number(p.xp)||0,level=Math.floor(xp/100)+1,within=xp%100;
 const set=(id,value)=>{const el=$(id);if(el)el.textContent=value};
 set('#progressTitle',t.title);set('#progressSubtitle',t.subtitle);set('#levelCaption',t.level);set('#playerLevel',level);set('#xpCurrent',xp+' XP');set('#xpNext',(100-within)+' '+t.next);set('#missionsTitle',t.missions);set('#missionsSubtitle',t.missionsSub);set('#historyTitle',t.history);set('#historySubtitle',t.historySub);
 const fill=$('#xpFill');if(fill)fill.style.width=within+'%';
 const missionRoot=$('#dailyMissionList');if(missionRoot){missionRoot.innerHTML='';[{id:'play',label:t.play,target:1,reward:5,count:p.daily.played},{id:'win',label:t.win,target:1,reward:8,count:p.daily.wins},{id:'three',label:t.three,target:3,reward:10,count:p.daily.played}].forEach(m=>{const done=p.daily.rewarded.includes(m.id),item=document.createElement('div');item.className='mission-item';const name=document.createElement('strong');name.textContent=m.label;const reward=document.createElement('span');reward.className='mission-reward';reward.textContent=done?t.done:'+'+m.reward+' ★';const meter=document.createElement('div');meter.className='mission-meter';const bar=document.createElement('i');bar.style.width=Math.min(100,m.count/m.target*100)+'%';meter.append(bar);const count=document.createElement('small');count.textContent=Math.min(m.count,m.target)+'/'+m.target;item.append(name,reward,meter,count);missionRoot.append(item)})}
 const historyRoot=$('#gameHistoryList');if(historyRoot){historyRoot.innerHTML='';const rows=Array.isArray(p.history)?p.history:[];if(!rows.length){const empty=document.createElement('div');empty.className='history-empty';empty.textContent=t.empty;historyRoot.append(empty)}rows.forEach(item=>{const rowEl=document.createElement('div');rowEl.className='history-item';const label=document.createElement('span');label.textContent=(item.mode==='genius'?'Genius':'Daily')+' · '+item.attempts+'/6';const result=document.createElement('strong');result.className='history-result '+(item.won?'win':'loss');result.textContent=item.won?t.won:t.lost;rowEl.append(label,result);historyRoot.append(rowEl)})}
}
let mathVoroHintUsed=false;
const hintButton=$('#hintBtn');if(hintButton)hintButton.addEventListener('click',()=>{const locale=window.mathvoroLanguage||document.documentElement.lang||'ar',t=mvProgressText[locale]||mvProgressText.en;if(!state.practice){msg(t.hintOnly);return}if(mathVoroHintUsed){msg(t.hintUsed);return}mathVoroHintUsed=true;msg(t.hintText+target[0])});

function submit(){if(quickMode&&quickRemaining()<=0){finishQuickGame();return}if(guess.length!==target.length){msg(lang==='ar'?`أكمل المعادلة: ${target.length} خانات.`:'Complete the equation: '+target.length+' tiles.');return}if(!validEquation(guess)){msg(lang==='ar'?'هذه ليست معادلة صحيحة. جرّب ترتيبًا آخر.':'That is not a valid equation. Try again.');return}const g=guess;paint(g,row);const solved=g===target;row++;const key=gameKey();const previous=quickMode?{}:(state.games[key]||{});if(!quickMode)state.games[key]={...previous,guesses:[...(previous.guesses||[]),g],row,over:solved||row>=6};if(solved||row>=6){over=true;if(quickMode){if(solved){quickSolved++;recordChallengePoints('quick',localDate,'quick:'+quickSessionKey+':'+quickSolved)}else quickFailed++;guess='';setTimeout(()=>{if(quickMode&&quickRemaining()>0){row=0;over=false;init()}else if(quickMode)finishQuickGame()},420);return}if(!state.practice){recordMathVoroProgress(solved,mode,row);state.played++;if(solved){state.wins++;state.streak++;state.maxStreak=Math.max(state.maxStreak,state.streak);state.dist[row-1]++;if(dateKey===localDate)recordChallengePoints(mode,dateKey,mode+':'+dateKey);const elapsedSeconds=Math.max(0,Math.floor((Date.now()-(previous.startedAt||Date.now()))/1000));const attempts=row;const points=Math.max(10,100-Math.max(0,attempts-1)*10-Math.min(30,Math.floor(elapsedSeconds/10)));recordLeaderboardWin(mode,dateKey,attempts,elapsedSeconds,points)}else state.streak=0;save();}setTimeout(()=>summary(solved),550)}else{guess='';save();$('#attemptLabel').textContent=`المحاولة ${row+1} من 6`;}}
async function copyText(text){if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text);return true}const area=document.createElement('textarea');area.value=text;area.style.position='fixed';area.style.opacity='0';document.body.append(area);area.select();const ok=document.execCommand('copy');area.remove();if(!ok)throw new Error('Copy failed');return true}
function msg(t){$('#message').textContent=t;setTimeout(()=>$('#message').textContent='',2800)}
function quickRemaining(){return Math.max(0,60-Math.floor((Date.now()-quickStartedAt)/1000))}
function updateQuickTimerDisplay(){const el=$('#quickTimer');if(!el)return;const remaining=quickRemaining();el.textContent=quickMode?'الوقت: '+remaining+' ث':'';el.classList.toggle('urgent',quickMode&&remaining<=10)}
function startQuickGame(){clearInterval(quickTimerHandle);quickMode=true;state.practice=false;$('#practiceToggle').checked=false;quickSolved=0;quickFailed=0;quickLastTarget='';quickUsedTargets.clear();quickSessionKey=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);quickStartedAt=Date.now();guess='';row=0;over=false;$('#modal').classList.add('hidden');$('.tab').forEach(x=>x.classList.remove('active'));$('#quickPlay').classList.add('active');init();updateQuickTimerDisplay();quickTimerHandle=setInterval(()=>{updateQuickTimerDisplay();if(quickRemaining()<=0)finishQuickGame()},250)}
function finishQuickGame(){if(!quickMode||over&&quickRemaining()<=0&&$('#modal').classList.contains('hidden')===false)return;clearInterval(quickTimerHandle);quickTimerHandle=null;over=true;$('#quickTimer').textContent='انتهى الوقت';$('#modalBody').innerHTML=`<p class="eyebrow">QUICK CHALLENGE</p><h2>انتهى التحدي السريع!</h2><p>حللت <strong>${quickSolved}</strong> ألغاز خلال 60 ثانية.</p><div class="summary-grid"><div><b>${quickSolved}</b><span>ألغاز محلولة</span></div><div><b>${quickFailed}</b><span>ألغاز لم تُحل</span></div></div><div class="share-row"><button class="primary" id="quickAgain">العب مرة أخرى</button><button class="secondary" id="quickBack">العودة لليومي</button></div>`;$('#modal').classList.remove('hidden');$('#quickAgain').onclick=startQuickGame;$('#quickBack').onclick=()=>{$('#modal').classList.add('hidden');quickMode=false;$('.tab').forEach(x=>x.classList.toggle('active',x.dataset.mode===mode));init();$('#quickTimer').textContent=''}}
function save(){localStorage.setItem('cipherState',JSON.stringify(state));saveNamedPlayerStats(localStorage.getItem(LAST_PLAYER_KEY)||localStorage.getItem('mathvoroDisplayName'));updateStats();renderMathVoroExtras()}
function updateStats(){$('#streak').textContent=state.streak;$('#winRate').textContent=state.played?Math.round(state.wins/state.played*100)+'%':'0%'}
function summary(win){const title=win?(lang==='ar'?'أحسنت! لقد كسرت الشفرة.':'Excellent! Cipher cracked.'):(lang==='ar'?'محاولة رائعة!':'Nice try!');$('#modalBody').innerHTML=`<p class="eyebrow">${win?'SUCCESS':'ROUND COMPLETE'}</p><h2>${title}</h2><p>${lang==='ar'?'المعادلة الصحيحة هي':'The equation was'} <strong>${target}</strong></p><div class="summary-grid"><div><b>${row}</b><span>${lang==='ar'?'المحاولات':'Attempts'}</span></div><div><b>${state.streak}</b><span>${lang==='ar'?'السلسلة':'Streak'}</span></div><div><b>${state.played}</b><span>${lang==='ar'?'الجولات':'Games'}</span></div></div><div class="share-row"><button class="primary" id="share">شارك النتيجة</button><button class="secondary" id="challenge">تحدي صديق</button></div>`;$('#modal').classList.remove('hidden');$('#share').onclick=async()=>{const text=`MathVoro ${mode==='daily'?'Daily':'Genius'} ${dateKey}\n${sharePattern()}\n${row}/6\n${location.href.split('?')[0]}`;try{if(navigator.share){await navigator.share({title:'MathVoro',text});msg(lang==='ar'?'تمت مشاركة نتيجتك.':'Your result was shared.')}else{await copyText(text);msg(lang==='ar'?'تم نسخ النتيجة بالمربعات الملونة. الصقها في رسالتك أو منشورك.':'Colored result copied. Paste it into your message or post.')}}catch(error){if(error?.name==='AbortError')return;try{await copyText(text);msg(lang==='ar'?'تم نسخ النتيجة بالمربعات الملونة.':'Colored result copied.')}catch{msg(lang==='ar'?'تعذرت المشاركة أو عملية النسخ. حاول مرة أخرى.':'Sharing or copying failed. Please try again.')}}};$('#challenge').onclick=()=>{const email=prompt(lang==='ar'?'اكتب البريد الإلكتروني لصديقك:':'Enter your friend’s email address:');if(!email)return;if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){msg(lang==='ar'?'البريد الإلكتروني غير صحيح.':'Invalid email address.');return}const url=new URL(location.href);url.searchParams.set('challengeDate',dateKey);url.searchParams.set('mode',mode);const subject=encodeURIComponent('تحدي MathVoro');const body=encodeURIComponent(`أتحداك تحل نفس لغز MathVoro!\nافتح الرابط وابدأ اللعب:\n${url.toString()}`);location.href=`mailto:${email.trim()}?subject=${subject}&body=${body}`}}
$('.tab').forEach(b=>b.onclick=()=>{clearInterval(quickTimerHandle);quickTimerHandle=null;quickMode=false;$('#quickTimer').textContent='';$('#quickPlay').classList.remove('active');$('.tab').forEach(x=>x.classList.remove('active'));b.classList.add('active');mode=b.dataset.mode;state.mode=mode;guess='';row=0;over=false;init()});$('#quickPlay').onclick=startQuickGame;$('#practiceToggle').onchange=e=>{clearInterval(quickTimerHandle);quickTimerHandle=null;quickMode=false;$('#quickTimer').textContent='';$('#quickPlay').classList.remove('active');state.practice=e.target.checked;if(state.practice){delete state.games[gameKey()];localStorage.setItem('cipherState',JSON.stringify(state))}guess='';row=0;over=false;init()};$('#newRound').onclick=()=>{clearInterval(quickTimerHandle);quickTimerHandle=null;quickMode=false;$('#quickTimer').textContent='';$('#quickPlay').classList.remove('active');state.practice=true;$('#practiceToggle').checked=true;delete state.games[gameKey()];localStorage.setItem('cipherState',JSON.stringify(state));guess='';row=0;over=false;init()};$('#closeModal').onclick=()=>$('#modal').classList.add('hidden');$('#helpBtn').onclick=()=>{msg(lang==='ar'?'الأخضر صحيح في مكانه، الكهرماني موجود بمكان آخر، والرمادي غير موجود.':'Green is right, amber is elsewhere, slate is absent.')};$('#statsBtn').onclick=()=>summary(false);
window.onkeydown=e=>{if(e.key==='Enter')press('enter');else if(e.key==='Backspace')press('back');else if('0123456789+-*/='.includes(e.key))press(e.key)};
$('#acceptCookie').onclick=()=>{localStorage.setItem('cookieOk','1');$('#cookie').remove()};if(localStorage.getItem('cookieOk'))$('#cookie').remove();
const tr={ar:{navGuide:'الدليل',navFaq:'الأسئلة الشائعة',navAbout:'من نحن',eyebrow:'لغز رياضي جديد كل يوم',heroTitle:'فكّر. احسب. اكسر الشفرة.',heroCopy:'ست خانات، ست محاولات، ومعادلة واحدة تنتظر أن تكتشفها.',streak:'السلسلة',winRate:'نسبة الفوز'},en:{navGuide:'Guide',navFaq:'FAQ',navAbout:'About',eyebrow:'A new math puzzle every day',heroTitle:'Think. Calculate. Crack the cipher.',heroCopy:'Six attempts. One equation. Your move.',streak:'Streak',winRate:'Win rate'}};
const languageButton=$('#langToggle');if(languageButton)languageButton.onclick=()=>{lang=lang==='ar'?'en':'ar';if(window.mathvoroSetLanguage)window.mathvoroSetLanguage(lang);else{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr'}languageButton.textContent=lang==='ar'?'EN':'ع';$('[data-i18n]').forEach(e=>e.textContent=tr[lang][e.dataset.i18n]||e.textContent);renderKeypad()};
function restoreLocalPlayerProfile(){
 try{
  profileRemoteWins=null;
  restoreNamedPlayerStats();
  const savedName=(localStorage.getItem(LAST_PLAYER_KEY)||localStorage.getItem('mathvoroDisplayName')||readPlayerCookie('mv_player_name')||'').trim();
  if(savedName){localStorage.setItem(LAST_PLAYER_KEY,savedName);localStorage.setItem('mathvoroDisplayName',savedName)}
  renderPlayerProfile();
 }catch(error){console.warn('Local player profile restore failed:',error)}
}
restoreLocalPlayerProfile();
renderMathVoroExtras();
init();$('.tab').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
restoreLocalPlayerProfile();
window.addEventListener('load',restoreLocalPlayerProfile);
window.addEventListener('pageshow',restoreLocalPlayerProfile);
restoreLeaderboardName().then(()=>{restoreNamedPlayerStats();renderPlayerProfile()}).catch(error=>{console.warn('Player profile startup restore failed:',error);restoreLocalPlayerProfile()});
setupLeaderboard();loadChallengeLeaderboard();
window.mathvoroRefreshLocalizedUI=function(){renderKeypad();renderPlayerProfile();renderMathVoroExtras();renderMathVoroProgress();loadLeaderboard();};
if(quickMode){const list=equations[mode];let pool=list.filter(item=>!quickUsedTargets.has(item));if(!pool.length){quickUsedTargets.clear();pool=list.filter(item=>item!==quickLastTarget)}target=pool[Math.floor(Math.random()*pool.length)];quickUsedTargets.add(target);quickLastTarget=target}else if(state.practice){const list=equations[mode],choices=list.filter(item=>item!==target),pool=choices.length?choices:list;target=pool[Math.floor(Math.random()*pool.length)]}else{target=chooseTarget()} const key=gameKey(); let saved=quickMode?null:state.games[key]; if(saved?.guesses?.some(g=>g.length!==target.length)){delete state.games[key];localStorage.setItem('cipherState',JSON.stringify(state));saved=null;} if(!state.practice&&!quickMode){if(!saved){saved={guesses:[],row:0,over:false,startedAt:Date.now()};state.games[key]=saved}else if(!saved.startedAt){saved.startedAt=Date.now();state.games[key]=saved}localStorage.setItem('cipherState',JSON.stringify(state))} row=saved?.row||0; over=!!saved?.over; $('#board').innerHTML=''; for(let r=0;r<6;r++){const el=document.createElement('div');el.className='row';el.style.gridTemplateColumns=`repeat(${target.length},1fr)`;for(let i=0;i<target.length;i++){const t=document.createElement('div');t.className='tile';t.dataset.r=r;t.dataset.i=i;el.append(t)}$('#board').append(el)}; renderKeypad(); updateStats(); if(saved?.guesses) saved.guesses.forEach((g,i)=>paint(g,i)); $('#attemptLabel').textContent=quickMode?'المحاولة 1 من 6':`المحاولة ${Math.min(row+1,6)} من 6`;if(quickMode)updateQuickTimerDisplay();}
function renderKeypad(){const keys=['1','2','3','4','5','6','7','8','9','0','+','-','*','/','='];const locale=window.mathvoroLanguage||document.documentElement.lang||'ar';const labels={ar:'إرسال',en:'Enter',es:'Enviar',fr:'Valider',de:'Eingabe',pt:'Enviar',tr:'Gönder',hi:'जमा करें',id:'Kirim',ja:'送信'};const submitLabel=labels[locale]||labels.en;$('#keypad').innerHTML=keys.map(k=>`<button class="key" data-key="${k}">${k}</button>`).join('')+`<button class="key wide" data-key="back">⌫</button><button class="key wide" data-key="enter">${submitLabel}</button>`;$$('#keypad .key').forEach(b=>b.addEventListener('click',event=>{event.preventDefault();press(b.dataset.key)}))}
function press(k){if(over)return;if(k==='back'){guess=guess.slice(0,-1)}else if(k==='enter'){submit();return}else if(guess.length<target.length)guess+=k;syncCurrent()}
function syncCurrent(){const tiles=$$('.tile').filter(t=>+t.dataset.r===row);tiles.forEach((t,i)=>{t.textContent=guess[i]||'';t.classList.toggle('filled',!!guess[i])})}
function feedback(g){let out=Array(g.length).fill('absent'), counts={};[...target].forEach(c=>counts[c]=(counts[c]||0)+1);[...g].forEach((c,i)=>{if(c===target[i]){out[i]='correct';counts[c]--}});[...g].forEach((c,i)=>{if(out[i]==='absent'&&counts[c]>0){out[i]='present';counts[c]--}});return out}
function paint(g,r){const f=feedback(g);[...g].forEach((c,i)=>{$(`.tile[data-r="${r}"][data-i="${i}"]`).textContent=c;setTimeout(()=>{const t=$(`.tile[data-r="${r}"][data-i="${i}"]`);t.classList.add(f[i]);const k=$(`.key[data-key="${CSS.escape(c)}"]`);if(k&&!k.classList.contains('correct'))k.classList.add(f[i])},i*35)})}

/* Supabase leaderboard */
const SUPABASE_URL='https://ugnjnsgtssecwgrjnzor.supabase.co';
const SUPABASE_KEY='sb_publishable_U_Z_rSMxFKZeBzWAWVVBqQ_BnmCrJKl';
let sb=null, leaderboardMode='daily', profileRemoteWins=null;

// First-party cookie fallback for browsers that fail to retain Web Storage.
function writePlayerCookie(key,value){
 try{document.cookie=key+'='+encodeURIComponent(value)+'; Max-Age=31536000; Path=/; SameSite=Lax; Secure'}catch{}
}
function readPlayerCookie(key){
 try{const item=document.cookie.split('; ').find(part=>part.startsWith(key+'='));return item?decodeURIComponent(item.slice(key.length+1)):''}catch{return ''}
}
function persistPlayerIdentity(session,name){
 if(session?.refresh_token)writePlayerCookie('mv_refresh',session.refresh_token);
 if(session?.user?.id)writePlayerCookie('mv_player_code',session.user.id.slice(0,8).toUpperCase());
 if(name)writePlayerCookie('mv_player_name',name);
}
// Durable backup for the player's anonymous Supabase session.
function savePlayerSessionBackup(session){
 return new Promise((resolve,reject)=>{
  try{
   const request=indexedDB.open('mathvoro-player-storage',1);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('sessions'))request.result.createObjectStore('sessions')};
   request.onsuccess=()=>{
    const db=request.result,tx=db.transaction('sessions','readwrite');
    tx.objectStore('sessions').put(session,'leaderboard-session');
    tx.oncomplete=()=>{db.close();resolve(true)};
    tx.onerror=()=>{db.close();reject(tx.error||new Error('تعذر حفظ النسخة الاحتياطية'))};
   };
   request.onerror=()=>reject(request.error||new Error('تعذر فتح التخزين الاحتياطي'));
  }catch(error){reject(error)}
 });
}
function readPlayerSessionBackup(){
 return new Promise((resolve)=>{
  try{
   const request=indexedDB.open('mathvoro-player-storage',1);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('sessions'))request.result.createObjectStore('sessions')};
   request.onsuccess=()=>{
    const db=request.result,tx=db.transaction('sessions','readonly'),get=tx.objectStore('sessions').get('leaderboard-session');
    get.onsuccess=()=>{const value=get.result||null;db.close();resolve(value)};
    get.onerror=()=>{db.close();resolve(null)};
   };
   request.onerror=()=>resolve(null);
  }catch{resolve(null)}
 });
}
const LAST_PLAYER_KEY='mathvoro_last_player';
function playerStatsKey(name){return 'mathvoro_profile_'+encodeURIComponent(String(name||'').trim().toLowerCase())}
function currentPlayerStats(){return {wins:Number(state.wins)||0,played:Number(state.played)||0,streak:Number(state.streak)||0,maxStreak:Number(state.maxStreak)||0,dist:Array.isArray(state.dist)?state.dist.slice():[0,0,0,0,0,0]}}
function saveNamedPlayerStats(name){const clean=String(name||'').trim();if(!clean)return;try{localStorage.setItem(LAST_PLAYER_KEY,clean);localStorage.setItem(playerStatsKey(clean),JSON.stringify(currentPlayerStats()))}catch(e){console.warn('Player profile save failed',e)}}
function restoreNamedPlayerStats(){
 let name='';
 try{name=(localStorage.getItem(LAST_PLAYER_KEY)||'').trim()||(localStorage.getItem('mathvoroDisplayName')||'').trim()||(readPlayerCookie('mv_player_name')||'').trim()}catch{}
 // Recover the saved player name from the per-player stats key if the name keys are missing.
 if(!name){try{const key=Object.keys(localStorage).find(k=>k.startsWith('mathvoro_profile_'));if(key)name=decodeURIComponent(key.slice('mathvoro_profile_'.length))}catch{}}
 if(!name)return '';
 try{
  const raw=localStorage.getItem(playerStatsKey(name));
  if(raw){
   const p=JSON.parse(raw);
   state.wins=Number(p.wins)||0;state.played=Number(p.played)||0;state.streak=Number(p.streak)||0;state.maxStreak=Number(p.maxStreak)||0;
   state.dist=Array.isArray(p.dist)?p.dist:[0,0,0,0,0,0];
  }
  // Always restore both identity keys, not only when creating a new stats record.
  localStorage.setItem(LAST_PLAYER_KEY,name);
  localStorage.setItem('mathvoroDisplayName',name);
  const code=localStorage.getItem('mathvoroPlayerCode')||readPlayerCookie('mv_player_code')||'';
  if(code&&!localStorage.getItem('mathvoroPlayerCode'))localStorage.setItem('mathvoroPlayerCode',code);
 }catch(e){console.warn('Player profile restore failed',e)}
 return name;
}
function leaderboardMessage(text){const el=$('#leaderboardStatus');if(el)el.textContent=text}
function renderLeaderboard(rows){
 const list=$('#leaderboardList');if(!list)return;list.innerHTML='';
 if(!rows||!rows.length){leaderboardMessage('لا توجد نتائج مسجلة حتى الآن.');return}
 leaderboardMessage('');
 rows.forEach((item,index)=>{
  const rowEl=document.createElement('div');rowEl.className='leader-row';
  const rank=document.createElement('span');rank.className='leader-rank';rank.textContent=item.rank??index+1;
  const name=document.createElement('span');name.className='leader-name';name.textContent=item.display_name||(window.mathvoroTranslate?window.mathvoroTranslate('لاعب',window.mathvoroLanguage||'en'):'Player');
  const details=document.createElement('div');details.className='leader-metrics';
  const points=Number(item.points)||0, wins=Number(item.wins)||0;
  const attempts=item.avg_attempts==null?'—':Number(item.avg_attempts).toFixed(1);
  const seconds=Number(item.avg_time_seconds)||0;
  const locale=window.mathvoroLanguage||document.documentElement.lang||'ar';
   const timeUnits={
    ar:{min:'د',sec:'ث'},en:{min:'min',sec:'s'},es:{min:'min',sec:'s'},fr:{min:'min',sec:'s'},de:{min:'Min.',sec:'Sek.'},pt:{min:'min',sec:'s'},tr:{min:'dk',sec:'sn'},hi:{min:'मि.',sec:'से.',},id:{min:'mnt',sec:'dtk'},ja:{min:'分',sec:'秒'}
   };
   const unit=timeUnits[locale]||timeUnits.en;
   const mins=Math.floor(seconds/60),secs=seconds%60;
   const time=mins>0?mins+' '+unit.min+' '+String(secs).padStart(2,'0')+' '+unit.sec:seconds+' '+unit.sec;
  const translate=window.mathvoroTranslate||((value)=>value);const metrics=[['النقاط',points,'points'],['الانتصارات',wins,''],['متوسط المحاولات',attempts,''],['متوسط الوقت',time,'']];
  metrics.forEach(([label,value,kind])=>{
   const metric=document.createElement('div');metric.className='leader-metric'+(kind?' '+kind:'');
   const number=document.createElement('strong');number.textContent=value;if(kind===''&&label==='متوسط الوقت'){number.dir='ltr';number.style.unicodeBidi='isolate';}
   const caption=document.createElement('span');caption.textContent=translate(label,locale);
   metric.append(number,caption);details.append(metric);
  });
  rowEl.append(rank,name,details);list.append(rowEl);
 });
}
async function loadLeaderboard(){
 const viewName=leaderboardMode==='all_time'?'leaderboard_all_time_v2':leaderboardMode==='weekly'?'leaderboard_weekly_v2':'leaderboard_daily_v2';
 leaderboardMessage('جارٍ تحميل المتصدرين...');
 let timer;
 try{
  const url=SUPABASE_URL+'/rest/v1/'+viewName+'?select=display_name,wins,points,avg_attempts,avg_time_seconds&order=points.desc,wins.desc,avg_time_seconds.asc&limit=10';
  const request=fetch(url,{method:'GET',headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+SUPABASE_KEY,'Accept':'application/json'}});
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('انتهت مهلة الاتصال بعد 10 ثوانٍ')),10000)});
  const response=await Promise.race([request,timeout]);
  if(!response.ok){
   const detail=await response.text();
   throw new Error('Supabase HTTP '+response.status+': '+detail.slice(0,220));
  }
  const data=await response.json();
  renderLeaderboard(Array.isArray(data)?data:[]);
 }catch(error){
  console.error('Leaderboard load failed:',error);
  leaderboardMessage(error.message?.includes('مهلة')?'الاتصال بـ Supabase تأخر أكثر من 10 ثوانٍ. اضغط تحديث وحاول مرة أخرى.':'تعذر تحميل المتصدرين: '+(error.message||'خطأ غير معروف'));
 }finally{clearTimeout(timer)}
}
async function getLeaderboardSession(){
 const key='mathvoroAuthSession';
 let session=null;
 try{session=JSON.parse(localStorage.getItem(key)||'null')}catch{}
 if(!session)session=await readPlayerSessionBackup();
 if(!session){const refreshToken=readPlayerCookie('mv_refresh');if(refreshToken)session={refresh_token:refreshToken};}
 if(session?.access_token&&session?.refresh_token&&session.expires_at>Date.now()/1000+60)return session;
 if(session?.refresh_token){
  const refreshed=await fetch(SUPABASE_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{'apikey':SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token})});
  if(refreshed.ok){
   const data=await refreshed.json();
   data.expires_at=Math.floor(Date.now()/1000)+(data.expires_in||3600);
   localStorage.setItem(key,JSON.stringify(data));
   try{await savePlayerSessionBackup(data)}catch(e){console.warn('Session backup unavailable',e)}
   persistPlayerIdentity(data,localStorage.getItem('mathvoroDisplayName')||'');
   localStorage.setItem('mathvoroPlayerCode',data.user.id.slice(0,8).toUpperCase());
   return data;
  }
  throw new Error('تعذر استعادة جلسة اللاعب الحالية. لم ننشئ حسابًا جديدًا حتى لا يتغير رمزك.');
 }
 if(session)throw new Error('بيانات جلسة اللاعب غير مكتملة. لم ننشئ حسابًا جديدًا حتى لا يتغير رمزك.');
 const response=await fetch(SUPABASE_URL+'/auth/v1/signup',{method:'POST',headers:{'apikey':SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({data:{}})});
 const data=await response.json();
 if(!response.ok||!data.access_token||!data.user?.id)throw new Error(data.msg||data.message||data.error_description||'تعذر إنشاء دخول مجهول في Supabase');
 data.expires_at=Math.floor(Date.now()/1000)+(data.expires_in||3600);
 localStorage.setItem(key,JSON.stringify(data));
 try{await savePlayerSessionBackup(data)}catch(e){console.warn('Session backup unavailable',e)}
 persistPlayerIdentity(data,localStorage.getItem('mathvoroDisplayName')||'');
 return data;
}
async function ensureLeaderboardUser(displayName){
 const session=await getLeaderboardSession();
 const response=await fetch(SUPABASE_URL+'/rest/v1/player_profiles?on_conflict=user_id',{
  method:'POST',
  headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json','Prefer':'resolution=merge-duplicates,return=minimal'},
  body:JSON.stringify({user_id:session.user.id,display_name:displayName})
 });
 if(!response.ok){const detail=await response.text();throw new Error('حفظ الاسم: '+detail.slice(0,240))}
 localStorage.setItem('mathvoroDisplayName',displayName);
 localStorage.setItem(LAST_PLAYER_KEY,displayName);
 saveNamedPlayerStats(displayName);
 persistPlayerIdentity(session,displayName);
 localStorage.setItem('mathvoroPlayerCode',session.user.id.slice(0,8).toUpperCase());
 try{
  await fetch(SUPABASE_URL+'/auth/v1/user',{
   method:'PUT',
   headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},
   body:JSON.stringify({data:{display_name:displayName}})
  });
 }catch(error){console.warn('Could not save player name to auth profile:',error)}
 return {userId:session.user.id,accessToken:session.access_token};
}
async function restoreLeaderboardName(){
 let localName=localStorage.getItem('mathvoroDisplayName')||readPlayerCookie('mv_player_name')||'';
 try{
  let savedSession=null;
  try{savedSession=JSON.parse(localStorage.getItem('mathvoroAuthSession')||'null')}catch{}
  if(!savedSession)savedSession=await readPlayerSessionBackup();
  if(!savedSession){const refreshToken=readPlayerCookie('mv_refresh');if(refreshToken)savedSession={refresh_token:refreshToken};}
  if(!savedSession){renderPlayerProfile();return localName;}
  if(savedSession.refresh_token&&!savedSession.access_token){const restored=await fetch(SUPABASE_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{'apikey':SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:savedSession.refresh_token})});if(!restored.ok)throw new Error('تعذر استعادة جلسة اللاعب من النسخة الاحتياطية.');savedSession=await restored.json();savedSession.expires_at=Math.floor(Date.now()/1000)+(savedSession.expires_in||3600);}
  localStorage.setItem('mathvoroAuthSession',JSON.stringify(savedSession));
  const session=await getLeaderboardSession();
  localStorage.setItem('mathvoroPlayerCode',session.user.id.slice(0,8).toUpperCase());
  try{await savePlayerSessionBackup(session)}catch(e){console.warn('Session backup unavailable',e)}
  persistPlayerIdentity(session,localName);
  const metadataName=session.user.user_metadata?.display_name;
  if(!localName&&typeof metadataName==='string'&&metadataName.trim())localName=metadataName.trim();
  if(!localName){
   const response=await fetch(SUPABASE_URL+'/rest/v1/player_profiles?select=display_name&user_id=eq.'+encodeURIComponent(session.user.id)+'&limit=1',{
    method:'GET',headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+session.access_token,'Accept':'application/json'}
   });
   if(!response.ok)throw new Error('تعذر قراءة ملف اللاعب من قاعدة البيانات (HTTP '+response.status+').');
   const rows=await response.json();
   const savedName=rows?.[0]?.display_name;
   if(typeof savedName==='string'&&savedName.trim())localName=savedName.trim();
  }
  if(localName){
   localStorage.setItem('mathvoroDisplayName',localName);
   persistPlayerIdentity(session,localName);
   try{await fetch(SUPABASE_URL+'/auth/v1/user',{method:'PUT',headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({data:{display_name:localName}})})}catch{}
  }
  const winsResponse=await fetch(SUPABASE_URL+'/rest/v1/player_wins?select=user_id&user_id=eq.'+encodeURIComponent(session.user.id),{
   method:'HEAD',headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+session.access_token,'Prefer':'count=exact','Range':'0-0'}
  });
  if(winsResponse.ok){
   const range=winsResponse.headers.get('content-range')||'';
   const total=range.split('/')[1];
   if(total&&total!=='*')profileRemoteWins=Number(total)||0;
  }
 }catch(error){
  console.warn('Could not restore leaderboard name:',error);
  leaderboardMessage('تعذر استرجاع ملف اللاعب: '+(error.message||'تحقق من اتصال قاعدة البيانات'));
 }
 return localName;
}
function renderPlayerProfile(){
 const name=localStorage.getItem(LAST_PLAYER_KEY)||localStorage.getItem('mathvoroDisplayName')||readPlayerCookie('mv_player_name')||'لاعب';
 let session=null;
 try{session=JSON.parse(localStorage.getItem('mathvoroAuthSession')||'null')}catch{}
 const nameEl=$('#profileName'),idEl=$('#profileId'),winsEl=$('#profileWins'),avatar=$('.profile-avatar');
 if(nameEl)nameEl.textContent=name||'لم تسجل اسمك بعد';
 const playerCode=session?.user?.id?session.user.id.slice(0,8).toUpperCase():(localStorage.getItem('mathvoroPlayerCode')||readPlayerCookie('mv_player_code')||'');
 if(idEl){const locale=window.mathvoroLanguage||document.documentElement.lang||'ar';const translate=window.mathvoroTranslate||((value)=>value);idEl.innerHTML=playerCode?translate('رمز اللاعب:',locale)+'<br><span class="player-code" dir="ltr">'+playerCode+'</span>':translate('سيظهر رمز اللاعب بعد تسجيل أول فوز',locale)}
 if(winsEl)winsEl.textContent=String(profileRemoteWins===null?(state.wins||0):profileRemoteWins);
 if(avatar)avatar.textContent=name?name.trim().charAt(0).toUpperCase():'M';
}
window.mathvoroEditProfile=async function(){
 const current=localStorage.getItem(LAST_PLAYER_KEY)||localStorage.getItem('mathvoroDisplayName')||'';
 const entered=prompt('اكتب اسم اللاعب الجديد (من 2 إلى 20 حرفًا):',current);
 if(entered===null)return;
 const displayName=entered.trim().slice(0,20);
 if(displayName.length<2){alert('الاسم يجب أن يكون حرفين على الأقل.');return}
 try{
  const auth=await ensureLeaderboardUser(displayName);
  localStorage.setItem('mathvoroDisplayName',displayName);
  localStorage.setItem(LAST_PLAYER_KEY,displayName);
  saveNamedPlayerStats(displayName);
  renderPlayerProfile();
  leaderboardMessage('تم تحديث اسم اللاعب بنجاح.');
 }catch(error){
  leaderboardMessage('تعذر تحديث الاسم: '+(error.message||'خطأ غير معروف'));
 }
};
async function recordChallengePoints(challengeMode,challengeDate,challengeKey){
 try{
  const session=await getLeaderboardSession();
  const displayName=(localStorage.getItem(LAST_PLAYER_KEY)||localStorage.getItem('mathvoroDisplayName')||readPlayerCookie('mv_player_name')||'').trim();
  if(displayName)await ensureLeaderboardUser(displayName);
  const response=await fetch(SUPABASE_URL+'/rest/v1/rpc/record_mathvoro_challenge',{
   method:'POST',
   headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},
   body:JSON.stringify({p_mode:challengeMode,p_challenge_date:challengeDate,p_challenge_key:challengeKey})
  });
  if(!response.ok){const detail=await response.text();throw new Error(detail.slice(0,220))}
  const recorded=await response.json();
  const feedback=$('#challengePointsFeedback');
  if(recorded&&feedback){const points=challengeMode==='daily'?10:challengeMode==='genius'?15:5;feedback.textContent='أحسنت! حصلت على '+points+' نقاط في هذا التحدي.'}
  await loadChallengeLeaderboard();
 }catch(error){console.warn('Challenge score save failed:',error)}
}
async function loadChallengeLeaderboard(){
 const list=$('#challengeLeaderboardList');if(!list)return;
 const status=$('#challengeLeaderboardStatus');
 if(status)status.textContent='جارٍ تحميل منافسة التحديات...';
 try{
  const response=await fetch(SUPABASE_URL+'/rest/v1/leaderboard_challenges_v1?select=display_name,daily_solved,genius_solved,quick_solved,total_points&order=total_points.desc,daily_solved.desc&limit=10',{
   headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+SUPABASE_KEY,'Accept':'application/json'}
  });
  if(!response.ok)throw new Error('HTTP '+response.status);
  const rows=await response.json();list.innerHTML='';
  if(!rows.length){if(status)status.textContent='لا توجد تحديات محلولة مسجلة حتى الآن.';return}
  if(status)status.textContent='';
  rows.forEach((item,index)=>{
   const line=document.createElement('div');line.className='challenge-rank-row';
   const rank=document.createElement('b');rank.className='challenge-rank-number';rank.textContent=String(index+1);
   const name=document.createElement('strong');name.className='challenge-rank-name';name.textContent=item.display_name||'لاعب';
   const stats=document.createElement('div');stats.className='challenge-rank-stats';
   [[item.daily_solved,'☀️','يومي','daily'],[item.genius_solved,'♛','عباقرة','genius'],[item.quick_solved,'⚡','سريع','quick']].forEach(([value,icon,label,kind])=>{const part=document.createElement('span');part.className='challenge-stat '+kind;part.title=label;part.setAttribute('aria-label',label+' '+Number(value||0));const symbol=document.createElement('i');symbol.textContent=icon;symbol.setAttribute('aria-hidden','true');const count=document.createElement('b');count.textContent=Number(value||0);part.append(symbol,count);stats.append(part)});
   const total=document.createElement('b');total.className='challenge-rank-total';const locale=window.mathvoroLanguage||document.documentElement.lang||'ar';const translate=window.mathvoroTranslate||((value)=>value);total.textContent=Number(item.total_points||0).toLocaleString(locale)+' '+translate('نقاط',locale);
   line.append(rank,name,stats,total);list.append(line);
  });
 }catch(error){console.warn('Challenge leaderboard load failed:',error);if(status)status.textContent='تعذر تحميل منافسة التحديات. اضغط تحديث.'}
}
window.mathvoroChallengeRefresh=loadChallengeLeaderboard;
async function recordLeaderboardWin(winMode=mode,winDate=dateKey,attempts=6,elapsedSeconds=0,points=0){
 if(winDate!==localDate)return;
 try{
  let displayName=await restoreLeaderboardName();
  if(!displayName){
   displayName=prompt('اختر اسمًا يظهر في قائمة المتصدرين (من 2 إلى 20 حرفًا):')||'لاعب';
   displayName=displayName.trim().slice(0,20);
   if(displayName.length<2)displayName='لاعب';
   localStorage.setItem('mathvoroDisplayName',displayName);
   localStorage.setItem(LAST_PLAYER_KEY,displayName);
   saveNamedPlayerStats(displayName);
  }
  const auth=await ensureLeaderboardUser(displayName);
  const response=await fetch(SUPABASE_URL+'/rest/v1/player_wins',{
   method:'POST',
   headers:{'apikey':SUPABASE_KEY,'Authorization':'Bearer '+auth.accessToken,'Content-Type':'application/json','Prefer':'return=minimal'},
   body:JSON.stringify({user_id:auth.userId,puzzle_date:winDate,mode:winMode,attempts,elapsed_seconds:elapsedSeconds,points})
  });
  if(!response.ok){
   const detail=await response.text();
   if(response.status!==409&&!detail.includes('23505'))throw new Error('حفظ الفوز: '+detail.slice(0,240));
  }
  leaderboardMessage('تم إرسال فوزك إلى المتصدرين. جارٍ تحديث القائمة...');
  await loadLeaderboard();
  renderPlayerProfile();
 }catch(error){
  console.error('Leaderboard win save failed:',error);
  leaderboardMessage('تعذر تسجيل الفوز: '+(error.message||'خطأ غير معروف'));
 }
}

window.mathvoroSyncDailyWin=async function(){
 const dailyTarget=equations.daily[hash(localDate+'daily')%equations.daily.length];
 const dailyGame=state.games[localDate+'daily'];
 if(!dailyGame?.guesses?.includes(dailyTarget)){
  leaderboardMessage('لم نعثر على فوز يومي محفوظ لهذا اليوم على هذا المتصفح.');
  return;
 }
 leaderboardMode='daily';
 $('.leader-tab').forEach(tab=>{
  const active=tab.dataset.board==='daily';
  tab.classList.toggle('active',active);
  tab.setAttribute('aria-selected',String(active));
 });
 leaderboardMessage('جارٍ مزامنة فوزك اليومي مع المتصدرين...');
 const attempts=dailyGame.guesses.length;
 const elapsedSeconds=Math.max(0,Math.floor((Date.now()-(dailyGame.startedAt||Date.now()))/1000));
 const points=Math.max(10,100-Math.max(0,attempts-1)*10-Math.min(30,Math.floor(elapsedSeconds/10)));
 await recordLeaderboardWin('daily',localDate,attempts,elapsedSeconds,points);
};

window.mathvoroLeaderboard=function(modeName){
 leaderboardMode=modeName==='weekly'?'weekly':modeName==='all_time'?'all_time':'daily';
 $$('.leader-tab').forEach(tab=>{
  const active=tab.dataset.board===leaderboardMode;
  tab.classList.toggle('active',active);
  tab.setAttribute('aria-selected',String(active));
 });
 leaderboardMessage('جارٍ تحميل '+(leaderboardMode==='daily'?'نتائج اليوم':leaderboardMode==='weekly'?'النتائج الأسبوعية':'النتائج الإجمالية')+'...');
 loadLeaderboard();
};
window.mathvoroLeaderboardRefresh=function(){
 leaderboardMessage('جارٍ تحديث قائمة المتصدرين...');
 loadLeaderboard();
};
async function setupLeaderboard(){
 leaderboardMessage('جارٍ تجهيز خدمة المتصدرين...');
 try{
  let library;
  try{
   library=await import('https://esm.sh/@supabase/supabase-js@2');
  }catch(firstError){
   library=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  }
  if(typeof library.createClient!=='function')throw new Error('تعذر تحميل دالة الاتصال');
  sb=library.createClient(SUPABASE_URL,SUPABASE_KEY);
  loadLeaderboard();
 }catch(error){
  console.error('Supabase library loading failed:',error);
  leaderboardMessage('تعذر تحميل مكتبة الاتصال. حدّث الصفحة أو جرّب بعد قليل.');
 }
}


/* Safe local achievements and daily reward: independent from puzzle/leaderboard logic. */
const mvFeatureText={
 ar:{daily:"مكافأة اليوم",claim:"احصل على 10 نجوم",claimed:"استلمت مكافأة اليوم",stars:"نجومك",achievements:"إنجازاتك",unlocked:"مكتمل",locked:"لم يكتمل",progress:"التقدم",items:[["أول خطوة","أكمل أول جولة"],["أول انتصار","اربح أول لغز"],["جامع الانتصارات","اربح 5 ألغاز"],["بطل الأرقام","اربح 10 ألغاز"],["مواظب","حقق سلسلة من 3 انتصارات"],["أسطورة MathVoro","حقق سلسلة من 7 انتصارات"],["محب التحدي","أكمل 25 جولة"]]},
 en:{daily:"Daily reward",claim:"Claim 10 stars",claimed:"Today's reward claimed",stars:"Your stars",achievements:"Your achievements",unlocked:"Unlocked",locked:"Locked",progress:"Progress",items:[["First step","Complete your first game"],["First victory","Win your first puzzle"],["Win collector","Win 5 puzzles"],["Number champion","Win 10 puzzles"],["On a streak","Reach a 3-win streak"],["MathVoro legend","Reach a 7-win streak"],["Puzzle lover","Complete 25 games"]]},
 es:{daily:"Recompensa diaria",claim:"Obtener 10 estrellas",claimed:"Recompensa de hoy reclamada",stars:"Tus estrellas",achievements:"Tus logros",unlocked:"Desbloqueado",locked:"Bloqueado",progress:"Progreso",items:[["Primer paso","Completa tu primera partida"],["Primera victoria","Gana tu primer reto"],["Coleccionista","Gana 5 retos"],["Campeón numérico","Gana 10 retos"],["En racha","Logra 3 victorias seguidas"],["Leyenda MathVoro","Logra 7 victorias seguidas"],["Amante de los retos","Completa 25 partidas"]]},
 fr:{daily:"Récompense quotidienne",claim:"Obtenir 10 étoiles",claimed:"Récompense du jour récupérée",stars:"Vos étoiles",achievements:"Vos succès",unlocked:"Débloqué",locked:"Verrouillé",progress:"Progression",items:[["Premier pas","Terminez une première partie"],["Première victoire","Gagnez votre premier puzzle"],["Collectionneur","Gagnez 5 puzzles"],["Champion des nombres","Gagnez 10 puzzles"],["Série en cours","Atteignez 3 victoires d'affilée"],["Légende MathVoro","Atteignez 7 victoires d'affilée"],["Passionné","Terminez 25 parties"]]},
 de:{daily:"Tagesbelohnung",claim:"10 Sterne abholen",claimed:"Heutige Belohnung abgeholt",stars:"Deine Sterne",achievements:"Deine Erfolge",unlocked:"Freigeschaltet",locked:"Gesperrt",progress:"Fortschritt",items:[["Erster Schritt","Schließe dein erstes Spiel ab"],["Erster Sieg","Gewinne dein erstes Rätsel"],["Siegesammler","Gewinne 5 Rätsel"],["Zahlenchampion","Gewinne 10 Rätsel"],["Siegesserie","Erreiche 3 Siege in Folge"],["MathVoro-Legende","Erreiche 7 Siege in Folge"],["Rätselfan","Schließe 25 Spiele ab"]]},
 pt:{daily:"Recompensa diária",claim:"Resgatar 10 estrelas",claimed:"Recompensa de hoje resgatada",stars:"Suas estrelas",achievements:"Suas conquistas",unlocked:"Desbloqueado",locked:"Bloqueado",progress:"Progresso",items:[["Primeiro passo","Complete sua primeira partida"],["Primeira vitória","Vença seu primeiro desafio"],["Colecionador","Vença 5 desafios"],["Campeão dos números","Vença 10 desafios"],["Em sequência","Alcance 3 vitórias seguidas"],["Lenda MathVoro","Alcance 7 vitórias seguidas"],["Fã de desafios","Complete 25 partidas"]]},
 tr:{daily:"Günlük ödül",claim:"10 yıldız al",claimed:"Bugünün ödülü alındı",stars:"Yıldızların",achievements:"Başarıların",unlocked:"Açıldı",locked:"Kilitli",progress:"İlerleme",items:[["İlk adım","İlk oyununu tamamla"],["İlk zafer","İlk bulmacanı kazan"],["Zafer koleksiyoncusu","5 bulmaca kazan"],["Sayı şampiyonu","10 bulmaca kazan"],["Seri yakala","Arka arkaya 3 zafer kazan"],["MathVoro efsanesi","Arka arkaya 7 zafer kazan"],["Bulmaca tutkunu","25 oyun tamamla"]]},
 hi:{daily:"दैनिक इनाम",claim:"10 सितारे प्राप्त करें",claimed:"आज का इनाम ले लिया गया",stars:"आपके सितारे",achievements:"आपकी उपलब्धियाँ",unlocked:"अनलॉक",locked:"लॉक",progress:"प्रगति",items:[["पहला कदम","अपना पहला गेम पूरा करें"],["पहली जीत","अपनी पहली पहेली जीतें"],["जीत संग्रहकर्ता","5 पहेलियाँ जीतें"],["अंक चैंपियन","10 पहेलियाँ जीतें"],["लगातार जीत","लगातार 3 जीत हासिल करें"],["MathVoro लीजेंड","लगातार 7 जीत हासिल करें"],["पहेली प्रेमी","25 गेम पूरे करें"]]},
 id:{daily:"Hadiah harian",claim:"Klaim 10 bintang",claimed:"Hadiah hari ini sudah diklaim",stars:"Bintangmu",achievements:"Pencapaianmu",unlocked:"Terbuka",locked:"Terkunci",progress:"Progres",items:[["Langkah pertama","Selesaikan permainan pertama"],["Kemenangan pertama","Menangkan teka-teki pertama"],["Pengumpul kemenangan","Menangkan 5 teka-teki"],["Juara angka","Menangkan 10 teka-teki"],["Beruntun","Raih 3 kemenangan beruntun"],["Legenda MathVoro","Raih 7 kemenangan beruntun"],["Pecinta teka-teki","Selesaikan 25 permainan"]]},
 ja:{daily:"デイリー報酬",claim:"星を10個受け取る",claimed:"今日の報酬を受け取りました",stars:"所持スター",achievements:"実績",unlocked:"解除済み",locked:"未解除",progress:"進行状況",items:[["最初の一歩","初めてゲームを完了"],["初勝利","初めてパズルに勝利"],["勝利コレクター","パズルで5勝"],["数字のチャンピオン","パズルで10勝"],["連勝中","3連勝を達成"],["MathVoroの伝説","7連勝を達成"],["パズル好き","25ゲームを完了"]]}
};
function renderMathVoroExtras(){
 const locale=window.mathvoroLanguage||document.documentElement.lang||'ar';
 const t=mvFeatureText[locale]||mvFeatureText.en;
 const stars=Number(localStorage.getItem('mathvoro_bonus_stars')||0);
 const claimed=localStorage.getItem('mathvoro_bonus_date')===localDate;
 const rewardStatus=$('#dailyRewardStatus'),claimButton=$('#claimDailyReward'),starsEl=$('#bonusStars');
 if(starsEl)starsEl.textContent=String(stars);
 if(rewardStatus)rewardStatus.textContent=claimed?t.claimed:t.daily;
 if(claimButton){claimButton.textContent=claimed?t.claim:t.claim;claimButton.disabled=claimed;claimButton.classList.toggle('claimed',claimed);claimButton.textContent=claimed?t.claimed:t.claim}
 const played=Number(state.played)||0,wins=Number(state.wins)||0,streak=Number(state.maxStreak)||0;
 const checks=[played>=1,wins>=1,wins>=5,wins>=10,streak>=3,streak>=7,played>=25];
 const values=[played,wins,wins,wins,streak,streak,played],targets=[1,1,5,10,3,7,25];
 const list=$('#achievementList');if(!list)return;
 list.innerHTML='';
 t.items.forEach((item,i)=>{
  const card=document.createElement('article');card.className='achievement-card'+(checks[i]?' unlocked':'');
  const icon=document.createElement('span');icon.className='achievement-icon';icon.textContent=['🚀','🏆','🥉','🥇','🔥','👑','🧩'][i];
  const copy=document.createElement('div');copy.className='achievement-copy';
  const title=document.createElement('strong');title.textContent=item[0];
  const desc=document.createElement('span');desc.textContent=item[1];
  const progress=document.createElement('small');progress.textContent=checks[i]?t.unlocked:t.progress+' '+Math.min(values[i],targets[i])+'/'+targets[i];
  copy.append(title,desc,progress);card.append(icon,copy);list.append(card);
 });
 const title=$('#dailyRewardTitle'),starsLabel=$('#bonusStarsLabel'),achTitle=$('#achievementsTitle');
 if(title)title.textContent=t.daily;if(starsLabel)starsLabel.textContent=t.stars;if(achTitle)achTitle.textContent=t.achievements;
}
const dailyRewardButton=$('#claimDailyReward');
if(dailyRewardButton)dailyRewardButton.addEventListener('click',()=>{
 if(localStorage.getItem('mathvoro_bonus_date')===localDate)return;
 const total=(Number(localStorage.getItem('mathvoro_bonus_stars')||0)||0)+10;
 localStorage.setItem('mathvoro_bonus_stars',String(total));
 localStorage.setItem('mathvoro_bonus_date',localDate);
 renderMathVoroExtras();
});


/* Local-only progression: no purchases, no changes to leaderboard scoring. */
const mvProgressText={
 ar:{title:"رحلتك في MathVoro",subtitle:"تقدمك ومهامك اليومية وسجل آخر جولاتك",level:"المستوى",next:"XP للمستوى التالي",missions:"مهام اليوم",missionsSub:"أنجز المهام لتحصل على نجوم مجانية",history:"آخر الجولات",historySub:"سجل نتائجك الأخيرة على هذا الجهاز",play:"أكمل جولة",win:"اربح جولة",three:"أكمل 3 جولات",done:"مكتملة",empty:"لا توجد جولات مسجلة بعد",won:"فوز",lost:"لم تفز",hint:"تلميح (اللعب الحر)",hintOnly:"التلميحات متاحة في اللعب الحر فقط",hintUsed:"استخدمت تلميح هذه الجولة",hintText:"ابدأ بهذا الرمز: "},
 en:{title:"Your MathVoro journey",subtitle:"Your progress, daily missions and recent games",level:"Level",next:"XP to next level",missions:"Daily missions",missionsSub:"Complete missions to earn free stars",history:"Recent games",historySub:"Your latest results on this device",play:"Complete a game",win:"Win a game",three:"Complete 3 games",done:"Completed",empty:"No games recorded yet",won:"Won",lost:"Not solved",hint:"Hint (practice only)",hintOnly:"Hints are available in practice mode only",hintUsed:"You already used this round's hint",hintText:"Start with this symbol: "},
 es:{title:"Tu recorrido en MathVoro",subtitle:"Progreso, misiones diarias y partidas recientes",level:"Nivel",next:"XP para el siguiente nivel",missions:"Misiones diarias",missionsSub:"Completa misiones y gana estrellas gratis",history:"Partidas recientes",historySub:"Tus últimos resultados en este dispositivo",play:"Completa una partida",win:"Gana una partida",three:"Completa 3 partidas",done:"Completada",empty:"Aún no hay partidas",won:"Victoria",lost:"No resuelto",hint:"Pista (solo práctica)",hintOnly:"Las pistas solo están disponibles en práctica",hintUsed:"Ya usaste la pista de esta ronda",hintText:"Empieza con este símbolo: "},
 fr:{title:"Votre parcours MathVoro",subtitle:"Progression, missions quotidiennes et parties récentes",level:"Niveau",next:"XP avant le niveau suivant",missions:"Missions du jour",missionsSub:"Terminez des missions pour gagner des étoiles",history:"Parties récentes",historySub:"Vos derniers résultats sur cet appareil",play:"Terminer une partie",win:"Gagner une partie",three:"Terminer 3 parties",done:"Terminée",empty:"Aucune partie enregistrée",won:"Victoire",lost:"Non résolu",hint:"Indice (entraînement)",hintOnly:"Les indices sont réservés au mode entraînement",hintUsed:"Indice déjà utilisé pour cette manche",hintText:"Commencez par ce symbole : "},
 de:{title:"Dein MathVoro-Weg",subtitle:"Fortschritt, Tagesaufgaben und letzte Spiele",level:"Level",next:"XP bis zum nächsten Level",missions:"Tagesaufgaben",missionsSub:"Erledige Aufgaben und verdiene kostenlose Sterne",history:"Letzte Spiele",historySub:"Deine letzten Ergebnisse auf diesem Gerät",play:"Spiel abschließen",win:"Spiel gewinnen",three:"3 Spiele abschließen",done:"Erledigt",empty:"Noch keine Spiele gespeichert",won:"Gewonnen",lost:"Nicht gelöst",hint:"Tipp (nur Übung)",hintOnly:"Tipps gibt es nur im Übungsmodus",hintUsed:"Tipp für diese Runde bereits genutzt",hintText:"Beginne mit diesem Zeichen: "},
 pt:{title:"Sua jornada no MathVoro",subtitle:"Progresso, missões diárias e partidas recentes",level:"Nível",next:"XP para o próximo nível",missions:"Missões diárias",missionsSub:"Complete missões e ganhe estrelas grátis",history:"Partidas recentes",historySub:"Seus últimos resultados neste dispositivo",play:"Complete uma partida",win:"Vença uma partida",three:"Complete 3 partidas",done:"Concluída",empty:"Nenhuma partida registrada",won:"Vitória",lost:"Não resolvido",hint:"Dica (apenas prática)",hintOnly:"Dicas disponíveis apenas no modo prática",hintUsed:"Você já usou a dica desta rodada",hintText:"Comece com este símbolo: "},
 tr:{title:"MathVoro yolculuğun",subtitle:"İlerlemen, günlük görevlerin ve son oyunların",level:"Seviye",next:"Sonraki seviye için XP",missions:"Günlük görevler",missionsSub:"Görevleri tamamla, ücretsiz yıldız kazan",history:"Son oyunlar",historySub:"Bu cihazdaki son sonuçların",play:"Bir oyunu tamamla",win:"Bir oyun kazan",three:"3 oyun tamamla",done:"Tamamlandı",empty:"Henüz oyun kaydı yok",won:"Kazandı",lost:"Çözülemedi",hint:"İpucu (yalnızca pratik)",hintOnly:"İpuçları yalnızca pratik modunda kullanılabilir",hintUsed:"Bu turda ipucu zaten kullanıldı",hintText:"Bu sembolle başla: "},
 hi:{title:"आपकी MathVoro यात्रा",subtitle:"प्रगति, दैनिक मिशन और हाल के गेम",level:"स्तर",next:"अगले स्तर के लिए XP",missions:"दैनिक मिशन",missionsSub:"मिशन पूरे करें और मुफ्त सितारे पाएं",history:"हाल के गेम",historySub:"इस डिवाइस पर आपके हाल के परिणाम",play:"एक गेम पूरा करें",win:"एक गेम जीतें",three:"3 गेम पूरे करें",done:"पूरा",empty:"अभी कोई गेम दर्ज नहीं है",won:"जीत",lost:"हल नहीं हुआ",hint:"संकेत (केवल अभ्यास)",hintOnly:"संकेत केवल अभ्यास मोड में उपलब्ध हैं",hintUsed:"इस राउंड का संकेत पहले ही इस्तेमाल हुआ",hintText:"इस चिह्न से शुरू करें: "},
 id:{title:"Perjalanan MathVoro",subtitle:"Progres, misi harian, dan permainan terbaru",level:"Level",next:"XP menuju level berikutnya",missions:"Misi harian",missionsSub:"Selesaikan misi untuk mendapat bintang gratis",history:"Permainan terbaru",historySub:"Hasil terakhirmu di perangkat ini",play:"Selesaikan permainan",win:"Menangkan permainan",three:"Selesaikan 3 permainan",done:"Selesai",empty:"Belum ada permainan tercatat",won:"Menang",lost:"Belum terpecahkan",hint:"Petunjuk (hanya latihan)",hintOnly:"Petunjuk hanya tersedia dalam mode latihan",hintUsed:"Petunjuk ronde ini sudah digunakan",hintText:"Mulai dengan simbol ini: "},
 ja:{title:"MathVoroの歩み",subtitle:"進捗、デイリーミッション、最近のゲーム",level:"レベル",next:"次のレベルまでのXP",missions:"デイリーミッション",missionsSub:"ミッションを達成して無料スターを獲得",history:"最近のゲーム",historySub:"この端末での最近の結果",play:"ゲームを完了",win:"ゲームに勝利",three:"3ゲームを完了",done:"完了",empty:"記録されたゲームはありません",won:"勝利",lost:"未解決",hint:"ヒント（練習のみ）",hintOnly:"ヒントは練習モードのみ利用できます",hintUsed:"このラウンドのヒントは使用済みです",hintText:"この記号から始めましょう: "}
};
function readProgress(){try{return JSON.parse(localStorage.getItem('mathvoro_progress_v1')||'{}')||{}}catch{return {}}}
function writeProgress(p){try{localStorage.setItem('mathvoro_progress_v1',JSON.stringify(p))}catch(error){console.warn('Progress save failed',error)}}
function freshDaily(p){if(p.day!==localDate){p.day=localDate;p.daily={played:0,wins:0,rewarded:[]}}if(!p.daily)p.daily={played:0,wins:0,rewarded:[]};return p}
function recordMathVoroProgress(won,gameMode,attemptCount){
 const p=freshDaily(readProgress());p.xp=(Number(p.xp)||0)+20+(won?20:0);p.totalPlayed=(Number(p.totalPlayed)||0)+1;p.totalWins=(Number(p.totalWins)||0)+(won?1:0);
 p.daily.played++;if(won)p.daily.wins++;
 p.history=Array.isArray(p.history)?p.history:[];p.history.unshift({date:localDate,mode:gameMode,won:!!won,attempts:attemptCount,xp:20+(won?20:0)});p.history=p.history.slice(0,8);
 const missions=[{id:'play',count:1,reward:5},{id:'win',count:1,reward:8},{id:'three',count:3,reward:10}];
 missions.forEach(m=>{const value=m.id==='play'?p.daily.played:m.id==='win'?p.daily.wins:p.daily.played;if(value>=m.count&&!p.daily.rewarded.includes(m.id)){p.daily.rewarded.push(m.id);localStorage.setItem('mathvoro_bonus_stars',String((Number(localStorage.getItem('mathvoro_bonus_stars')||0)||0)+m.reward))}});
 writeProgress(p);renderMathVoroProgress();
}
function renderMathVoroProgress(){
 const root=$('#progressHub');if(!root)return;const locale=window.mathvoroLanguage||document.documentElement.lang||'ar',t=mvProgressText[locale]||mvProgressText.en,p=freshDaily(readProgress()),xp=Number(p.xp)||0,level=Math.floor(xp/100)+1,within=xp%100;
 const set=(id,value)=>{const el=$(id);if(el)el.textContent=value};
 set('#progressTitle',t.title);set('#progressSubtitle',t.subtitle);set('#levelCaption',t.level);set('#playerLevel',level);set('#xpCurrent',xp+' XP');set('#xpNext',(100-within)+' '+t.next);set('#missionsTitle',t.missions);set('#missionsSubtitle',t.missionsSub);set('#historyTitle',t.history);set('#historySubtitle',t.historySub);
 const fill=$('#xpFill');if(fill)fill.style.width=within+'%';
 const missionRoot=$('#dailyMissionList');if(missionRoot){missionRoot.innerHTML='';[{id:'play',label:t.play,target:1,reward:5,count:p.daily.played},{id:'win',label:t.win,target:1,reward:8,count:p.daily.wins},{id:'three',label:t.three,target:3,reward:10,count:p.daily.played}].forEach(m=>{const done=p.daily.rewarded.includes(m.id),item=document.createElement('div');item.className='mission-item';const name=document.createElement('strong');name.textContent=m.label;const reward=document.createElement('span');reward.className='mission-reward';reward.textContent=done?t.done:'+'+m.reward+' ★';const meter=document.createElement('div');meter.className='mission-meter';const bar=document.createElement('i');bar.style.width=Math.min(100,m.count/m.target*100)+'%';meter.append(bar);const count=document.createElement('small');count.textContent=Math.min(m.count,m.target)+'/'+m.target;item.append(name,reward,meter,count);missionRoot.append(item)})}
 const historyRoot=$('#gameHistoryList');if(historyRoot){historyRoot.innerHTML='';const rows=Array.isArray(p.history)?p.history:[];if(!rows.length){const empty=document.createElement('div');empty.className='history-empty';empty.textContent=t.empty;historyRoot.append(empty)}rows.forEach(item=>{const rowEl=document.createElement('div');rowEl.className='history-item';const label=document.createElement('span');label.textContent=(item.mode==='genius'?'Genius':'Daily')+' · '+item.attempts+'/6';const result=document.createElement('strong');result.className='history-result '+(item.won?'win':'loss');result.textContent=item.won?t.won:t.lost;rowEl.append(label,result);historyRoot.append(rowEl)})}
}
let mathVoroHintUsed=false;
const hintButton=$('#hintBtn');if(hintButton)hintButton.addEventListener('click',()=>{const locale=window.mathvoroLanguage||document.documentElement.lang||'ar',t=mvProgressText[locale]||mvProgressText.en;if(!state.practice){msg(t.hintOnly);return}if(mathVoroHintUsed){msg(t.hintUsed);return}mathVoroHintUsed=true;msg(t.hintText+target[0])});

function submit(){if(quickMode&&quickRemaining()<=0){finishQuickGame();return}if(guess.length!==target.length){msg(lang==='ar'?`أكمل المعادلة: ${target.length} خانات.`:'Complete the equation: '+target.length+' tiles.');return}if(!validEquation(guess)){msg(lang==='ar'?'هذه ليست معادلة صحيحة. جرّب ترتيبًا آخر.':'That is not a valid equation. Try again.');return}const g=guess;paint(g,row);const solved=g===target;row++;const key=gameKey();const previous=quickMode?{}:(state.games[key]||{});if(!quickMode)state.games[key]={...previous,guesses:[...(previous.guesses||[]),g],row,over:solved||row>=6};if(solved||row>=6){over=true;if(quickMode){if(solved){quickSolved++;recordChallengePoints('quick',localDate,'quick:'+quickSessionKey+':'+quickSolved)}else quickFailed++;guess='';setTimeout(()=>{if(quickMode&&quickRemaining()>0){row=0;over=false;init()}else if(quickMode)finishQuickGame()},420);return}if(!state.practice){recordMathVoroProgress(solved,mode,row);state.played++;if(solved){state.wins++;state.streak++;state.maxStreak=Math.max(state.maxStreak,state.streak);state.dist[row-1]++;if(dateKey===localDate)recordChallengePoints(mode,dateKey,mode+':'+dateKey);const elapsedSeconds=Math.max(0,Math.floor((Date.now()-(previous.startedAt||Date.now()))/1000));const attempts=row;const points=Math.max(10,100-Math.max(0,attempts-1)*10-Math.min(30,Math.floor(elapsedSeconds/10)));recordLeaderboardWin(mode,dateKey,attempts,elapsedSeconds,points)}else state.streak=0;save();}setTimeout(()=>summary(solved),550)}else{guess='';save();$('#attemptLabel').textContent=`المحاولة ${row+1} من 6`;}}
async function copyText(text){if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text);return true}const area=document.createElement('textarea');area.value=text;area.style.position='fixed';area.style.opacity='0';document.body.append(area);area.select();const ok=document.execCommand('copy');area.remove();if(!ok)throw new Error('Copy failed');return true}
function msg(t){$('#message').textContent=t;setTimeout(()=>$('#message').textContent='',2800)}
function quickRemaining(){return Math.max(0,60-Math.floor((Date.now()-quickStartedAt)/1000))}
function updateQuickTimerDisplay(){const el=$('#quickTimer');if(!el)return;const remaining=quickRemaining();el.textContent=quickMode?'الوقت: '+remaining+' ث':'';el.classList.toggle('urgent',quickMode&&remaining<=10)}
function startQuickGame(){clearInterval(quickTimerHandle);quickMode=true;state.practice=false;$('#practiceToggle').checked=false;quickSolved=0;quickFailed=0;quickLastTarget='';quickUsedTargets.clear();quickSessionKey=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);quickStartedAt=Date.now();guess='';row=0;over=false;$('#modal').classList.add('hidden');$$('.tab').forEach(x=>x.classList.remove('active'));$('#quickPlay').classList.add('active');init();updateQuickTimerDisplay();quickTimerHandle=setInterval(()=>{updateQuickTimerDisplay();if(quickRemaining()<=0)finishQuickGame()},250)}
function finishQuickGame(){if(!quickMode||over&&quickRemaining()<=0&&$('#modal').classList.contains('hidden')===false)return;clearInterval(quickTimerHandle);quickTimerHandle=null;over=true;$('#quickTimer').textContent='انتهى الوقت';$('#modalBody').innerHTML=`<p class="eyebrow">QUICK CHALLENGE</p><h2>انتهى التحدي السريع!</h2><p>حللت <strong>${quickSolved}</strong> ألغاز خلال 60 ثانية.</p><div class="summary-grid"><div><b>${quickSolved}</b><span>ألغاز محلولة</span></div><div><b>${quickFailed}</b><span>ألغاز لم تُحل</span></div></div><div class="share-row"><button class="primary" id="quickAgain">العب مرة أخرى</button><button class="secondary" id="quickBack">العودة لليومي</button></div>`;$('#modal').classList.remove('hidden');$('#quickAgain').onclick=startQuickGame;$('#quickBack').onclick=()=>{$('#modal').classList.add('hidden');quickMode=false;$$('.tab').forEach(x=>x.classList.toggle('active',x.dataset.mode===mode));init();$('#quickTimer').textContent=''}}
function save(){localStorage.setItem('cipherState',JSON.stringify(state));saveNamedPlayerStats(localStorage.getItem(LAST_PLAYER_KEY)||localStorage.getItem('mathvoroDisplayName'));updateStats();renderMathVoroExtras()}
function updateStats(){$('#streak').textContent=state.streak;$('#winRate').textContent=state.played?Math.round(state.wins/state.played*100)+'%':'0%'}
function summary(win){const title=win?(lang==='ar'?'أحسنت! لقد كسرت الشفرة.':'Excellent! Cipher cracked.'):(lang==='ar'?'محاولة رائعة!':'Nice try!');$('#modalBody').innerHTML=`<p class="eyebrow">${win?'SUCCESS':'ROUND COMPLETE'}</p><h2>${title}</h2><p>${lang==='ar'?'المعادلة الصحيحة هي':'The equation was'} <strong>${target}</strong></p><div class="summary-grid"><div><b>${row}</b><span>${lang==='ar'?'المحاولات':'Attempts'}</span></div><div><b>${state.streak}</b><span>${lang==='ar'?'السلسلة':'Streak'}</span></div><div><b>${state.played}</b><span>${lang==='ar'?'الجولات':'Games'}</span></div></div><div class="share-row"><button class="primary" id="share">شارك النتيجة</button><button class="secondary" id="challenge">تحدي صديق</button></div>`;$('#modal').classList.remove('hidden');$('#share').onclick=async()=>{const text=`MathVoro ${mode==='daily'?'Daily':'Genius'} ${dateKey}\n${sharePattern()}\n${row}/6\n${location.href.split('?')[0]}`;try{if(navigator.share){await navigator.share({title:'MathVoro',text});msg(lang==='ar'?'تمت مشاركة نتيجتك.':'Your result was shared.')}else{await copyText(text);msg(lang==='ar'?'تم نسخ النتيجة بالمربعات الملونة. الصقها في رسالتك أو منشورك.':'Colored result copied. Paste it into your message or post.')}}catch(error){if(error?.name==='AbortError')return;try{await copyText(text);msg(lang==='ar'?'تم نسخ النتيجة بالمربعات الملونة.':'Colored result copied.')}catch{msg(lang==='ar'?'تعذرت المشاركة أو عملية النسخ. حاول مرة أخرى.':'Sharing or copying failed. Please try again.')}}};$('#challenge').onclick=()=>{const email=prompt(lang==='ar'?'اكتب البريد الإلكتروني لصديقك:':'Enter your friend’s email address:');if(!email)return;if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){msg(lang==='ar'?'البريد الإلكتروني غير صحيح.':'Invalid email address.');return}const url=new URL(location.href);url.searchParams.set('challengeDate',dateKey);url.searchParams.set('mode',mode);const subject=encodeURIComponent('تحدي MathVoro');const body=encodeURIComponent(`أتحداك تحل نفس لغز MathVoro!\nافتح الرابط وابدأ اللعب:\n${url.toString()}`);location.href=`mailto:${email.trim()}?subject=${subject}&body=${body}`}}
$$('.tab').forEach(b=>b.onclick=()=>{clearInterval(quickTimerHandle);quickTimerHandle=null;quickMode=false;$('#quickTimer').textContent='';$('#quickPlay').classList.remove('active');$$('.tab').forEach(x=>x.classList.remove('active'));b.classList.add('active');mode=b.dataset.mode;state.mode=mode;guess='';row=0;over=false;init()});$('#quickPlay').onclick=startQuickGame;$('#practiceToggle').onchange=e=>{clearInterval(quickTimerHandle);quickTimerHandle=null;quickMode=false;$('#quickTimer').textContent='';$('#quickPlay').classList.remove('active');state.practice=e.target.checked;if(state.practice){delete state.games[gameKey()];localStorage.setItem('cipherState',JSON.stringify(state))}guess='';row=0;over=false;init()};$('#newRound').onclick=()=>{clearInterval(quickTimerHandle);quickTimerHandle=null;quickMode=false;$('#quickTimer').textContent='';$('#quickPlay').classList.remove('active');state.practice=true;$('#practiceToggle').checked=true;delete state.games[gameKey()];localStorage.setItem('cipherState',JSON.stringify(state));guess='';row=0;over=false;init()};$('#closeModal').onclick=()=>$('#modal').classList.add('hidden');$('#helpBtn').onclick=()=>{msg(lang==='ar'?'الأخضر صحيح في مكانه، الكهرماني موجود بمكان آخر، والرمادي غير موجود.':'Green is right, amber is elsewhere, slate is absent.')};$('#statsBtn').onclick=()=>summary(false);
window.onkeydown=e=>{if(e.key==='Enter')press('enter');else if(e.key==='Backspace')press('back');else if('0123456789+-*/='.includes(e.key))press(e.key)};
$('#acceptCookie').onclick=()=>{localStorage.setItem('cookieOk','1');$('#cookie').remove()};if(localStorage.getItem('cookieOk'))$('#cookie').remove();
const tr={ar:{navGuide:'الدليل',navFaq:'الأسئلة الشائعة',navAbout:'من نحن',eyebrow:'لغز رياضي جديد كل يوم',heroTitle:'فكّر. احسب. اكسر الشفرة.',heroCopy:'ست خانات، ست محاولات، ومعادلة واحدة تنتظر أن تكتشفها.',streak:'السلسلة',winRate:'نسبة الفوز'},en:{navGuide:'Guide',navFaq:'FAQ',navAbout:'About',eyebrow:'A new math puzzle every day',heroTitle:'Think. Calculate. Crack the cipher.',heroCopy:'Six attempts. One equation. Your move.',streak:'Streak',winRate:'Win rate'}};
const languageButton=$('#langToggle');if(languageButton)languageButton.onclick=()=>{lang=lang==='ar'?'en':'ar';if(window.mathvoroSetLanguage)window.mathvoroSetLanguage(lang);else{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr'}languageButton.textContent=lang==='ar'?'EN':'ع';$('[data-i18n]').forEach(e=>e.textContent=tr[lang][e.dataset.i18n]||e.textContent);renderKeypad()};
function restoreLocalPlayerProfile(){
 try{
  profileRemoteWins=null;
  restoreNamedPlayerStats();
  const savedName=(localStorage.getItem(LAST_PLAYER_KEY)||localStorage.getItem('mathvoroDisplayName')||readPlayerCookie('mv_player_name')||'').trim();
  if(savedName){localStorage.setItem(LAST_PLAYER_KEY,savedName);localStorage.setItem('mathvoroDisplayName',savedName)}
  renderPlayerProfile();
 }catch(error){console.warn('Local player profile restore failed:',error)}
}
restoreLocalPlayerProfile();
renderMathVoroExtras();
renderMathVoroProgress();
init();$('.tab').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
restoreLocalPlayerProfile();
window.addEventListener('load',restoreLocalPlayerProfile);
window.addEventListener('pageshow',restoreLocalPlayerProfile);
restoreLeaderboardName().then(()=>{restoreNamedPlayerStats();renderPlayerProfile()}).catch(error=>{console.warn('Player profile startup restore failed:',error);restoreLocalPlayerProfile()});
setupLeaderboard();loadChallengeLeaderboard();
window.mathvoroRefreshLocalizedUI=function(){renderKeypad();renderPlayerProfile();renderMathVoroExtras();renderMathVoroProgress();loadLeaderboard();};
