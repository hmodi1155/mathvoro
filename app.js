const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const equations={daily:['2+3=5','4*2=8','9-4=5','8/2=4','6+1=7','3*3=9','7-2=5'],genius:['15-3*2=9','18/3+2=8','24/3+1=9','20-4*3=8','30/5+2=8','18-2*5=8','12/3+5=9']};
const state=JSON.parse(localStorage.getItem('cipherState')||'null')||{date:'',mode:'daily',practice:false,streak:0,maxStreak:0,played:0,wins:0,dist:[0,0,0,0,0,0],games:{}};
let mode='daily', target='', guess='', row=0, over=false, lang='ar';
const today=new Date(); const localDate=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-'); const params=new URLSearchParams(location.search); const requestedDate=params.get('challengeDate'); const dateKey=requestedDate&&/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)?requestedDate:localDate; const requestedMode=params.get('mode'); if(requestedMode==='genius'||requestedMode==='daily') mode=requestedMode; if(requestedDate) state.practice=false; const hash=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
function chooseTarget(){const list=equations[mode]; return list[hash(dateKey+mode)%list.length]}
function gameKey(){return dateKey+mode+(state.practice?'p':'')}
function sharePattern(){const saved=state.games[gameKey()];const guesses=saved?.guesses||[];return guesses.map(g=>feedback(g).map(x=>x==='correct'?'🟩':x==='present'?'🟨':'⬛').join('')).join('\n')}
function validEquation(s){if(!s.includes('=')||s.indexOf('=')!==s.lastIndexOf('=')||!/^[0-9+\-*/=]+$/.test(s))return false; const [a,b]=s.split('=');if(!a||!b||!/^[0-9]+$/.test(b)||/[+\-*/]$/.test(a)||/^[+*/]/.test(a))return false; try{return Function('return '+a)()===Number(b)&&Number.isFinite(Function('return '+a)())}catch{return false}}
function init(){target=state.practice?equations[mode][Math.floor(Math.random()*equations[mode].length)]:chooseTarget(); const key=gameKey(); let saved=state.games[key]; if(saved?.guesses?.some(g=>g.length!==target.length)){delete state.games[key];localStorage.setItem('cipherState',JSON.stringify(state));saved=null;} row=saved?.row||0; over=!!saved?.over; $('#board').innerHTML=''; for(let r=0;r<6;r++){const el=document.createElement('div');el.className='row';el.style.gridTemplateColumns=`repeat(${target.length},1fr)`;for(let i=0;i<target.length;i++){const t=document.createElement('div');t.className='tile';t.dataset.r=r;t.dataset.i=i;el.append(t)}$('#board').append(el)}; renderKeypad(); updateStats(); if(saved?.guesses) saved.guesses.forEach((g,i)=>paint(g,i)); $('#attemptLabel').textContent=`المحاولة ${Math.min(row+1,6)} من 6`;}
function renderKeypad(){const keys=['1','2','3','4','5','6','7','8','9','0','+','-','*','/','='];$('#keypad').innerHTML=keys.map(k=>`<button class="key" data-key="${k}">${k}</button>`).join('')+`<button class="key wide" data-key="back">⌫</button><button class="key wide" data-key="enter">إرسال</button>`;$$('.key').forEach(b=>b.onclick=()=>press(b.dataset.key))}
function press(k){if(over)return;if(k==='back'){guess=guess.slice(0,-1)}else if(k==='enter'){submit();return}else if(guess.length<target.length)guess+=k;syncCurrent()}
function syncCurrent(){const tiles=$$('.tile').filter(t=>+t.dataset.r===row);tiles.forEach((t,i)=>{t.textContent=guess[i]||'';t.classList.toggle('filled',!!guess[i])})}
function feedback(g){let out=Array(g.length).fill('absent'), counts={};[...target].forEach(c=>counts[c]=(counts[c]||0)+1);[...g].forEach((c,i)=>{if(c===target[i]){out[i]='correct';counts[c]--}});[...g].forEach((c,i)=>{if(out[i]==='absent'&&counts[c]>0){out[i]='present';counts[c]--}});return out}
function paint(g,r){const f=feedback(g);[...g].forEach((c,i)=>{$(`.tile[data-r="${r}"][data-i="${i}"]`).textContent=c;setTimeout(()=>{const t=$(`.tile[data-r="${r}"][data-i="${i}"]`);t.classList.add(f[i]);const k=$(`.key[data-key="${CSS.escape(c)}"]`);if(k&&!k.classList.contains('correct'))k.classList.add(f[i])},i*35)})}
function submit(){if(guess.length!==target.length){msg(lang==='ar'?`أكمل المعادلة: ${target.length} خانات.`:'Complete the equation: '+target.length+' tiles.');return}if(!validEquation(guess)){msg(lang==='ar'?'هذه ليست معادلة صحيحة. جرّب ترتيبًا آخر.':'That is not a valid equation. Try again.');return}const g=guess;paint(g,row);const solved=g===target;row++;const key=gameKey();state.games[key]={guesses:[...(state.games[key]?.guesses||[]),g],row,over:solved||row>=6};if(solved||row>=6){over=true;if(solved&&!state.practice&&dateKey===localDate){window.recordMathVoroWin?.(mode,dateKey);}if(!state.practice){state.played++;if(solved){state.wins++;state.streak++;state.maxStreak=Math.max(state.maxStreak,state.streak);state.dist[row-1]++}else state.streak=0;save();}setTimeout(()=>summary(solved),550)}else{guess='';save();$('#attemptLabel').textContent=`المحاولة ${row+1} من 6`;}}
async function copyText(text){if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text);return true}const area=document.createElement('textarea');area.value=text;area.style.position='fixed';area.style.opacity='0';document.body.append(area);area.select();const ok=document.execCommand('copy');area.remove();if(!ok)throw new Error('Copy failed');return true}
function msg(t){$('#message').textContent=t;setTimeout(()=>$('#message').textContent='',2800)}
function save(){localStorage.setItem('cipherState',JSON.stringify(state));updateStats()}
function updateStats(){$('#streak').textContent=state.streak;$('#winRate').textContent=state.played?Math.round(state.wins/state.played*100)+'%':'0%'}
function summary(win){const title=win?(lang==='ar'?'أحسنت! لقد كسرت الشفرة.':'Excellent! Cipher cracked.'):(lang==='ar'?'محاولة رائعة!':'Nice try!');$('#modalBody').innerHTML=`<p class="eyebrow">${win?'SUCCESS':'ROUND COMPLETE'}</p><h2>${title}</h2><p>${lang==='ar'?'المعادلة الصحيحة هي':'The equation was'} <strong>${target}</strong></p><div class="summary-grid"><div><b>${row}</b><span>${lang==='ar'?'المحاولات':'Attempts'}</span></div><div><b>${state.streak}</b><span>${lang==='ar'?'السلسلة':'Streak'}</span></div><div><b>${state.played}</b><span>${lang==='ar'?'الجولات':'Games'}</span></div></div><div class="share-row"><button class="primary" id="share">شارك النتيجة</button><button class="secondary" id="challenge">تحدي صديق</button></div>`;$('#modal').classList.remove('hidden');$('#share').onclick=async()=>{const text=`MathVoro ${mode==='daily'?'Daily':'Genius'} ${dateKey}\n${sharePattern()}\n${row}/6`;try{await copyText(text);msg(lang==='ar'?'تم نسخ النتيجة. الصقها في رسالتك أو منشورك.':'Result copied. Paste it into your message or post.')}catch{msg(lang==='ar'?'تعذر النسخ تلقائيًا. حاول مرة أخرى.':'Could not copy automatically. Please try again.')}};$('#challenge').onclick=()=>{const email=prompt(lang==='ar'?'اكتب البريد الإلكتروني لصديقك:':'Enter your friend’s email address:');if(!email)return;if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){msg(lang==='ar'?'البريد الإلكتروني غير صحيح.':'Invalid email address.');return}const url=new URL(location.href);url.searchParams.set('challengeDate',dateKey);url.searchParams.set('mode',mode);const subject=encodeURIComponent('تحدي MathVoro');const body=encodeURIComponent(`أتحداك تحل نفس لغز MathVoro!\nافتح الرابط وابدأ اللعب:\n${url.toString()}`);location.href=`mailto:${email.trim()}?subject=${subject}&body=${body}`}}
$('.tab').forEach(b=>b.onclick=()=>{$$('.tab').forEach(x=>x.classList.remove('active'));b.classList.add('active');mode=b.dataset.mode;state.mode=mode;guess='';row=0;over=false;init()});$('#practiceToggle').onchange=e=>{state.practice=e.target.checked;guess='';row=0;over=false;init()};$('#newRound').onclick=()=>{state.practice=true;$('#practiceToggle').checked=true;guess='';row=0;over=false;init()};$('#closeModal').onclick=()=>$('#modal').classList.add('hidden');$('#helpBtn').onclick=()=>{msg(lang==='ar'?'الأخضر صحيح في مكانه، الكهرماني موجود بمكان آخر، والرمادي غير موجود.':'Green is right, amber is elsewhere, slate is absent.')};$('#statsBtn').onclick=()=>summary(false);
window.onkeydown=e=>{if(e.key==='Enter')press('enter');else if(e.key==='Backspace')press('back');else if('0123456789+-*/='.includes(e.key))press(e.key)};
$('#acceptCookie').onclick=()=>{localStorage.setItem('cookieOk','1');$('#cookie').remove()};if(localStorage.getItem('cookieOk'))$('#cookie').remove();
const tr={ar:{navGuide:'الدليل',navFaq:'الأسئلة الشائعة',navAbout:'من نحن',eyebrow:'لغز رياضي جديد كل يوم',heroTitle:'فكّر. احسب. اكسر الشفرة.',heroCopy:'ست خانات، ست محاولات، ومعادلة واحدة تنتظر أن تكتشفها.',streak:'السلسلة',winRate:'نسبة الفوز'},en:{navGuide:'Guide',navFaq:'FAQ',navAbout:'About',eyebrow:'A new math puzzle every day',heroTitle:'Think. Calculate. Crack the cipher.',heroCopy:'Six attempts. One equation. Your move.',streak:'Streak',winRate:'Win rate'}};
$('#langToggle').onclick=()=>{lang=lang==='ar'?'en':'ar';document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';$('#langToggle').textContent=lang==='ar'?'EN':'ع';$$('[data-i18n]').forEach(e=>e.textContent=tr[lang][e.dataset.i18n]||e.textContent)};
init();$('.tab').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));

// MathVoro online leaderboard (Supabase)
const MATHVORO_SUPABASE_URL='https://ugnjnsgtssecwgrjnzor.supabase.co';
const MATHVORO_SUPABASE_KEY='sb_publishable_U_Z_rSMxFKZeBzWAWVVBqQ_BnmCrJKl';
let mvClient=null, mvUser=null, mvName='';
async function initMathVoroLeaderboard(){
  const status=document.getElementById('leaderboardStatus');
  try{
    if(!window.supabase?.createClient) throw new Error('Supabase library unavailable');
    mvClient=window.supabase.createClient(MATHVORO_SUPABASE_URL,MATHVORO_SUPABASE_KEY);
    const {data:{session}}=await mvClient.auth.getSession();
    if(session){mvUser=session.user;}
    else {const {data,error}=await mvClient.auth.signInAnonymously();if(error)throw error;mvUser=data.user;}
    const {data:profile,error:profileError}=await mvClient.from('player_profiles').select('display_name').eq('user_id',mvUser.id).maybeSingle();
    if(profileError)throw profileError;
    if(profile?.display_name){mvName=profile.display_name;}
    else {await askMathVoroName();}
    if(status)status.textContent=mvName?'مسجل باسم '+mvName:'يمكنك اختيار اسمك';
    await loadMathVoroLeaderboards();
  }catch(error){
    console.error('MathVoro leaderboard:',error);
    if(status)status.textContent='تعذر الاتصال بقائمة المتصدرين حاليًا';
  }
}
async function askMathVoroName(){
  const entered=prompt('اختر اسمًا يظهر في قائمة المتصدرين (2 إلى 20 حرفًا):');
  if(!entered){const el=document.getElementById('leaderboardStatus');if(el)el.textContent='اختر اسمًا للمشاركة في الترتيب';return;}
  const name=entered.trim().replace(/\s+/g,' ');
  if(name.length<2||name.length>20){alert('الاسم يجب أن يكون بين حرفين و20 حرفًا.');return askMathVoroName();}
  const {error}=await mvClient.from('player_profiles').upsert({user_id:mvUser.id,display_name:name},{onConflict:'user_id'});
  if(error)throw error;
  mvName=name;
  const el=document.getElementById('leaderboardStatus');if(el)el.textContent='مسجل باسم '+mvName;
}
window.recordMathVoroWin=async function(winMode,winDate){
  if(!mvClient||!mvUser||!mvName)return;
  const {error}=await mvClient.from('player_wins').insert({user_id:mvUser.id,puzzle_date:winDate,mode:winMode});
  if(error&&error.code!=='23505')console.error('Could not record MathVoro win:',error);
  await loadMathVoroLeaderboards();
};
async function loadMathVoroLeaderboards(){
  if(!mvClient)return;
  const tabs=[['daily','leaderboard_daily'],['weekly','leaderboard_weekly'],['all','leaderboard_all_time']];
  for(const [key,view] of tabs){
    const list=document.getElementById('leaders-'+key);if(!list)continue;
    list.replaceChildren();
    const {data,error}=await mvClient.from(view).select('display_name,wins').order('wins',{ascending:false}).limit(10);
    if(error){list.textContent='تعذر تحميل النتائج';continue;}
    if(!data?.length){list.textContent='لا توجد نتائج بعد';continue;}
    data.forEach((player,index)=>{
      const item=document.createElement('li');
      const name=document.createElement('span');name.textContent=player.display_name;
      const wins=document.createElement('b');wins.textContent=player.wins+' فوز';
      const rank=document.createElement('strong');rank.textContent='#'+(index+1);
      item.append(rank,name,wins);list.append(item);
    });
  }
}
document.getElementById('leaderboardName')?.addEventListener('click',async()=>{
  if(!mvClient||!mvUser)return;
  try{await askMathVoroName();}catch(e){console.error(e);alert('تعذر حفظ الاسم. حاول مرة أخرى.');}
});
document.getElementById('leaderboardRefresh')?.addEventListener('click',loadMathVoroLeaderboards);
document.querySelectorAll('[data-leaderboard-tab]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('[data-leaderboard-tab]').forEach(b=>b.classList.toggle('active',b===button));
  document.querySelectorAll('.leaderboard-list').forEach(list=>list.hidden=list.id!=='leaders-'+button.dataset.leaderboardTab);
}));
initMathVoroLeaderboard();
