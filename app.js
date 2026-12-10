const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const equations={daily:['2+3=5','4*2=8','9-4=5','8/2=4','6+1=7','3*3=9','7-2=5'],genius:['15-3*2=9','18/3+2=8','24/3+1=9','20-4*3=8','30/5+2=8','18-2*5=8','12/3+5=9']};
const defaults={date:'',mode:'daily',practice:false,streak:0,maxStreak:0,played:0,wins:0,dist:[0,0,0,0,0,0],games:{}};
let stored={};
try{stored=JSON.parse(localStorage.getItem('cipherState')||'{}')||{}}catch{stored={}}
const state={...defaults,...stored,games:stored.games&&typeof stored.games==='object'?stored.games:{},dist:Array.isArray(stored.dist)?stored.dist:defaults.dist};
let mode='daily', target='', guess='', row=0, over=false, lang=window.mathvoroLanguage||document.documentElement.lang||'en';
let quickMode=false,quickStartedAt=0,quickTimerHandle=null,quickSolved=0,quickFailed=0,quickLastTarget='',quickSessionKey='',quickUsedTargets=new Set();
const currentLocale=()=>((window.mathvoroLanguage||document.documentElement.lang||'en')==='es'?'es':'en');
const T=s=>window.mathvoroTranslate?window.mathvoroTranslate(s,currentLocale()):s;
const today=new Date();
const localDate=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
const params=new URLSearchParams(location.search);
const requestedDate=params.get('challengeDate');
const dateKey=requestedDate&&/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)?requestedDate:localDate;
const requestedMode=params.get('mode');
if(requestedMode==='genius'||requestedMode==='daily') mode=requestedMode;
if(requestedDate) state.practice=false;
const hash=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);

function puzzleNumberForDate(isoDate){
 const epoch=Date.UTC(2026,6,22); // #1 = 2026-07-22 -> 2026-12-10 = #142
 const parts=String(isoDate||'').split('-').map(Number);
 if(parts.length!==3||parts.some(Number.isNaN))return 1;
 const current=Date.UTC(parts[0],parts[1]-1,parts[2]);
 return Math.max(1,Math.floor((current-epoch)/86400000)+1);
}

function buildEquationPools(){
 const daily=new Set(),genius=new Set(),ops=['+','-','*','/'];
 const evaluate=expression=>{
  try{return Function('return '+expression)()}catch{return NaN}
 };
 for(let a=1;a<=9;a++)for(let b=1;b<=9;b++)for(const op of ops){
  const value=evaluate(a+op+b);
  if(Number.isInteger(value)&&value>=0&&value<=9)daily.add(a+op+b+'='+value);
 }
 for(let a=10;a<=99;a++)for(let b=1;b<=9;b++)for(let c=1;c<=9;c++)for(const op1 of ops)for(const op2 of ops){
  const expression=a+op1+b+op2+c,value=evaluate(expression);
  if(Number.isInteger(value)&&value>=0&&value<=9)genius.add(expression+'='+value);
 }
 for(let a=10;a<=99;a++)for(let b=10;b<=99;b++)for(const op of ops){
  const expression=a+op+b,value=evaluate(expression);
  if(Number.isInteger(value)&&value>=10&&value<=99)genius.add(expression+'='+value);
 }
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
function sharePattern(){
 const saved=state.games[gameKey()];
 const guesses=saved?.guesses||[];
 return guesses.map(g=>feedback(g).map(x=>x==='correct'?'🟩':x==='present'?'🟨':'⬜').join('')).join('\n');
}
function buildShareText(won){
 const locale=currentLocale();
 const num=puzzleNumberForDate(dateKey);
 const modeLabel=mode==='daily'?(locale==='es'?'Diario':'Daily'):(locale==='es'?'Genios':'Genius');
 const score=won?`${row}/6`:'X/6';
 const header=`MathVoro ${modeLabel} #${num} — ${score}`;
 const grid=sharePattern();
 return `${header}\n${grid}\nhttps://mathvoro.com`;
}
function showCopyToast(text){
 let toast=document.getElementById('mvCopyToast');
 if(!toast){
  toast=document.createElement('div');
  toast.id='mvCopyToast';
  toast.className='mv-copy-toast';
  toast.setAttribute('role','status');
  toast.setAttribute('aria-live','polite');
  document.body.appendChild(toast);
 }
 toast.textContent=text;
 toast.classList.add('is-visible');
 clearTimeout(toast._hideTimer);
 toast._hideTimer=setTimeout(()=>toast.classList.remove('is-visible'),2200);
}
function validEquation(s){
 if(!s.includes('=')||s.indexOf('=')!==s.lastIndexOf('=')||!/^[0-9+\-*/=]+$/.test(s))return false;
 const [a,b]=s.split('=');
 if(!a||!b||!/^[0-9]+$/.test(b)||/[+\-*/]$/.test(a)||/^[+*/]/.test(a))return false;
 try{return Function('return '+a)()===Number(b)&&Number.isFinite(Function('return '+a)())}catch{return false}
}
function attemptText(n){
 return currentLocale()==='es'?`Intento ${n} de 6`:`Attempt ${n} of 6`;
}
function init(){
 mathVoroHintUsed=false;
 if(quickMode){
  const list=equations[mode];
  let pool=list.filter(item=>!quickUsedTargets.has(item));
  if(!pool.length){quickUsedTargets.clear();pool=list.filter(item=>item!==quickLastTarget)}
  target=pool[Math.floor(Math.random()*pool.length)];
  quickUsedTargets.add(target);
  quickLastTarget=target;
 }else if(state.practice){
  const list=equations[mode],choices=list.filter(item=>item!==target),pool=choices.length?choices:list;
  target=pool[Math.floor(Math.random()*pool.length)];
 }else{
  target=chooseTarget();
 }
 const key=gameKey();
 let saved=quickMode?null:state.games[key];
 mathVoroHintUsed=!!saved?.hintUsed;
 if(saved?.guesses?.some(g=>g.length!==target.length)){
  delete state.games[key];
  localStorage.setItem('cipherState',JSON.stringify(state));
  saved=null;
 }
 if(!state.practice&&!quickMode){
  if(!saved){saved={guesses:[],row:0,over:false,startedAt:Date.now()};state.games[key]=saved}
  else if(!saved.startedAt){saved.startedAt=Date.now();state.games[key]=saved}
  localStorage.setItem('cipherState',JSON.stringify(state));
 }
 row=saved?.row||0;
 over=!!saved?.over;
 $('#board').innerHTML='';
 for(let r=0;r<6;r++){
  const el=document.createElement('div');
  el.className='row';
  el.style.gridTemplateColumns=`repeat(${target.length},1fr)`;
  for(let i=0;i<target.length;i++){
   const t=document.createElement('div');
   t.className='tile';
   t.dataset.r=r;
   t.dataset.i=i;
   el.append(t);
  }
  $('#board').append(el);
 }
 renderKeypad();
 updateStats();
 if(saved?.guesses) saved.guesses.forEach((g,i)=>paint(g,i));
 $('#attemptLabel').textContent=quickMode?attemptText(1):attemptText(Math.min(row+1,6));
 if(quickMode)updateQuickTimerDisplay();
}
function renderKeypad(){
 const keys=['1','2','3','4','5','6','7','8','9','0','+','-','*','/','='];
 const submitLabel=currentLocale()==='es'?'Enviar':'Enter';
 $('#keypad').innerHTML=keys.map(k=>`<button class="key" data-key="${k}">${k}</button>`).join('')+`<button class="key wide" data-key="back">⌫</button><button class="key wide" data-key="enter">${submitLabel}</button>`;
 $$('#keypad .key').forEach(b=>b.addEventListener('click',event=>{event.preventDefault();press(b.dataset.key)}));
}
function press(k){if(over)return;if(k==='back'){guess=guess.slice(0,-1)}else if(k==='enter'){submit();return}else if(guess.length<target.length)guess+=k;syncCurrent()}
function syncCurrent(){const tiles=$$('.tile').filter(t=>+t.dataset.r===row);tiles.forEach((t,i)=>{t.textContent=guess[i]||'';t.classList.toggle('filled',!!guess[i])})}
function feedback(g){let out=Array(g.length).fill('absent'), counts={};[...target].forEach(c=>counts[c]=(counts[c]||0)+1);[...g].forEach((c,i)=>{if(c===target[i]){out[i]='correct';counts[c]--}});[...g].forEach((c,i)=>{if(out[i]==='absent'&&counts[c]>0){out[i]='present';counts[c]--}});return out}
function paint(g,r){const f=feedback(g);[...g].forEach((c,i)=>{$(`.tile[data-r="${r}"][data-i="${i}"]`).textContent=c;setTimeout(()=>{const t=$(`.tile[data-r="${r}"][data-i="${i}"]`);t.classList.add(f[i]);const k=$(`.key[data-key="${CSS.escape(c)}"]`);if(k&&!k.classList.contains('correct'))k.classList.add(f[i])},i*35)})}

/* Local-only player profile (100% localStorage) */
const LAST_PLAYER_KEY='mathvoro_last_player';
function playerStatsKey(name){return 'mathvoro_profile_'+encodeURIComponent(String(name||'').trim().toLowerCase())}
function currentPlayerStats(){return {wins:Number(state.wins)||0,played:Number(state.played)||0,streak:Number(state.streak)||0,maxStreak:Number(state.maxStreak)||0,dist:Array.isArray(state.dist)?state.dist.slice():[0,0,0,0,0,0]}}
function saveNamedPlayerStats(name){
 const clean=String(name||'').trim();
 if(!clean)return;
 try{
  localStorage.setItem(LAST_PLAYER_KEY,clean);
  localStorage.setItem('mathvoroDisplayName',clean);
  localStorage.setItem(playerStatsKey(clean),JSON.stringify(currentPlayerStats()));
 }catch(e){console.warn('Player profile save failed',e)}
}
function restoreNamedPlayerStats(){
 let name='';
 try{name=(localStorage.getItem(LAST_PLAYER_KEY)||'').trim()||(localStorage.getItem('mathvoroDisplayName')||'').trim()}catch{}
 if(!name){try{const key=Object.keys(localStorage).find(k=>k.startsWith('mathvoro_profile_'));if(key)name=decodeURIComponent(key.slice('mathvoro_profile_'.length))}catch{}}
 if(!name)return '';
 try{
  const raw=localStorage.getItem(playerStatsKey(name));
  if(raw){
   const p=JSON.parse(raw);
   state.wins=Number(p.wins)||0;state.played=Number(p.played)||0;state.streak=Number(p.streak)||0;state.maxStreak=Number(p.maxStreak)||0;
   state.dist=Array.isArray(p.dist)?p.dist:[0,0,0,0,0,0];
  }
  localStorage.setItem(LAST_PLAYER_KEY,name);
  localStorage.setItem('mathvoroDisplayName',name);
 }catch(e){console.warn('Player profile restore failed',e)}
 return name;
}
function renderPlayerProfile(){
 const locale=currentLocale();
 const defaultName=locale==='es'?'Jugador':'Player';
 const name=localStorage.getItem(LAST_PLAYER_KEY)||localStorage.getItem('mathvoroDisplayName')||defaultName;
 const nameEl=$('#profileName'),idEl=$('#profileId'),winsEl=$('#profileWins'),avatar=$('.profile-avatar');
 if(nameEl)nameEl.textContent=name;
 if(idEl)idEl.textContent=locale==='es'?'Progreso guardado localmente en este navegador':'Progress saved locally in this browser';
 if(winsEl)winsEl.textContent=String(state.wins||0);
 if(avatar)avatar.textContent=name?name.trim().charAt(0).toUpperCase():'M';
}
window.mathvoroEditProfile=function(){
 const locale=currentLocale();
 const current=localStorage.getItem(LAST_PLAYER_KEY)||localStorage.getItem('mathvoroDisplayName')||'';
 const entered=prompt(locale==='es'?'Escribe tu nombre de jugador (de 2 a 20 caracteres):':'Enter your player name (2 to 20 characters):',current);
 if(entered===null)return;
 const displayName=entered.trim().slice(0,20);
 if(displayName.length<2){
  alert(locale==='es'?'El nombre debe tener al menos 2 caracteres.':'Name must be at least 2 characters.');
  return;
 }
 saveNamedPlayerStats(displayName);
 renderPlayerProfile();
};

/* Local achievements and daily reward */
const mvFeatureText={
 en:{daily:"Daily reward",claim:"Claim 10 stars",claimed:"Today's reward claimed",stars:"Your stars",achievements:"Your achievements",unlocked:"Unlocked",locked:"Locked",progress:"Progress",items:[["First step","Complete your first game"],["First victory","Win your first puzzle"],["Win collector","Win 5 puzzles"],["Number champion","Win 10 puzzles"],["On a streak","Reach a 3-win streak"],["MathVoro legend","Reach a 7-win streak"],["Puzzle lover","Complete 25 games"]]},
 es:{daily:"Recompensa diaria",claim:"Obtener 10 estrellas",claimed:"Recompensa de hoy reclamada",stars:"Tus estrellas",achievements:"Tus logros",unlocked:"Desbloqueado",locked:"Bloqueado",progress:"Progreso",items:[["Primer paso","Completa tu primera partida"],["Primera victoria","Gana tu primer reto"],["Coleccionista","Gana 5 retos"],["Campeón numérico","Gana 10 retos"],["En racha","Logra 3 victorias seguidas"],["Leyenda MathVoro","Logra 7 victorias seguidas"],["Amante de los retos","Completa 25 partidas"]]}
};
function renderMathVoroExtras(){
 const t=mvFeatureText[currentLocale()];
 const stars=Number(localStorage.getItem('mathvoro_bonus_stars')||0);
 const claimed=localStorage.getItem('mathvoro_bonus_date')===localDate;
 const rewardStatus=$('#dailyRewardStatus'),claimButton=$('#claimDailyReward'),starsEl=$('#bonusStars');
 if(starsEl)starsEl.textContent=String(stars);
 if(rewardStatus)rewardStatus.textContent=claimed?t.claimed:t.daily;
 if(claimButton){claimButton.disabled=claimed;claimButton.classList.toggle('claimed',claimed);claimButton.textContent=claimed?t.claimed:t.claim}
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

/* Local-only progression */
const mvProgressText={
 en:{title:"Your MathVoro journey",subtitle:"Your progress, daily missions and recent games",level:"Level",next:"XP to next level",missions:"Daily missions",missionsSub:"Complete missions to earn free stars",history:"Recent games",historySub:"Your latest results on this device",play:"Complete a game",win:"Win a game",three:"Complete 3 games",done:"Completed",empty:"No games recorded yet",won:"Won",lost:"Not solved"},
 es:{title:"Tu recorrido en MathVoro",subtitle:"Progreso, misiones diarias y partidas recientes",level:"Nivel",next:"XP para el siguiente nivel",missions:"Misiones diarias",missionsSub:"Completa misiones y gana estrellas gratis",history:"Partidas recientes",historySub:"Tus últimos resultados en este dispositivo",play:"Completa una partida",win:"Gana una partida",three:"Completa 3 partidas",done:"Completada",empty:"Aún no hay partidas",won:"Victoria",lost:"No resuelto"}
};
function readProgress(){try{return JSON.parse(localStorage.getItem('mathvoro_progress_v1')||'{}')||{}}catch{return {}}}
function writeProgress(p){try{localStorage.setItem('mathvoro_progress_v1',JSON.stringify(p))}catch(error){console.warn('Progress save failed',error)}}
function freshDaily(p){if(p.day!==localDate){p.day=localDate;p.daily={played:0,wins:0,rewarded:[]}}if(!p.daily)p.daily={played:0,wins:0,rewarded:[]};return p}
function awardMathVoroXP(amount){const p=freshDaily(readProgress()),award=Math.max(0,Math.floor(Number(amount)||0));p.xp=(Number(p.xp)||0)+award;writeProgress(p);renderMathVoroProgress();return Number(p.xp)||0}
window.mathVoroAwardXP=awardMathVoroXP;
window.mathVoroCurrentLevel=()=>{const level=Number($('#playerLevel')?.textContent);return Number.isFinite(level)&&level>0?level:1};
function recordMathVoroProgress(won,gameMode,attemptCount){
 const p=freshDaily(readProgress());p.xp=(Number(p.xp)||0)+20+(won?20:0);p.totalPlayed=(Number(p.totalPlayed)||0)+1;p.totalWins=(Number(p.totalWins)||0)+(won?1:0);
 p.daily.played++;if(won)p.daily.wins++;
 p.history=Array.isArray(p.history)?p.history:[];p.history.unshift({date:localDate,mode:gameMode,won:!!won,attempts:attemptCount,xp:20+(won?20:0)});p.history=p.history.slice(0,8);
 const missions=[{id:'play',count:1,reward:5},{id:'win',count:1,reward:8},{id:'three',count:3,reward:10}];
 missions.forEach(m=>{const value=m.id==='play'?p.daily.played:m.id==='win'?p.daily.wins:p.daily.played;if(value>=m.count&&!p.daily.rewarded.includes(m.id)){p.daily.rewarded.push(m.id);localStorage.setItem('mathvoro_bonus_stars',String((Number(localStorage.getItem('mathvoro_bonus_stars')||0)||0)+m.reward))}});
 writeProgress(p);renderMathVoroProgress();
}
function renderMathVoroProgress(){
 const root=$('#progressHub');if(!root)return;
 const t=mvProgressText[currentLocale()],p=freshDaily(readProgress()),xp=Number(p.xp)||0,level=Math.floor(xp/100)+1,within=xp%100;
 const set=(id,value)=>{const el=$(id);if(el)el.textContent=value};
 set('#progressTitle',t.title);set('#progressSubtitle',t.subtitle);set('#levelCaption',t.level);set('#playerLevel',level);set('#xpCurrent',xp+' XP');set('#xpNext',(100-within)+' '+t.next);set('#missionsTitle',t.missions);set('#missionsSubtitle',t.missionsSub);set('#historyTitle',t.history);set('#historySubtitle',t.historySub);
 const fill=$('#xpFill');if(fill)fill.style.width=within+'%';
 const missionRoot=$('#dailyMissionList');if(missionRoot){missionRoot.innerHTML='';[{id:'play',label:t.play,target:1,reward:5,count:p.daily.played},{id:'win',label:t.win,target:1,reward:8,count:p.daily.wins},{id:'three',label:t.three,target:3,reward:10,count:p.daily.played}].forEach(m=>{const done=p.daily.rewarded.includes(m.id),item=document.createElement('div');item.className='mission-item';const name=document.createElement('strong');name.textContent=m.label;const reward=document.createElement('span');reward.className='mission-reward';reward.textContent=done?t.done:'+'+m.reward+' ★';const meter=document.createElement('div');meter.className='mission-meter';const bar=document.createElement('i');bar.style.width=Math.min(100,m.count/m.target*100)+'%';meter.append(bar);const count=document.createElement('small');count.textContent=Math.min(m.count,m.target)+'/'+m.target;item.append(name,reward,meter,count);missionRoot.append(item)})}
 const historyRoot=$('#gameHistoryList');if(historyRoot){historyRoot.innerHTML='';const rows=Array.isArray(p.history)?p.history:[];if(!rows.length){const empty=document.createElement('div');empty.className='history-empty';empty.textContent=t.empty;historyRoot.append(empty)}rows.forEach(item=>{const rowEl=document.createElement('div');rowEl.className='history-item';const label=document.createElement('span');label.textContent=(item.mode==='genius'?(currentLocale()==='es'?'Genios':'Genius'):(currentLocale()==='es'?'Diario':'Daily'))+' · '+item.attempts+'/6';const result=document.createElement('strong');result.className='history-result '+(item.won?'win':'loss');result.textContent=item.won?t.won:t.lost;rowEl.append(label,result);historyRoot.append(rowEl)})}
}
let mathVoroHintUsed=false;

function submit(){
 if(quickMode&&quickRemaining()<=0){finishQuickGame();return}
 if(guess.length!==target.length){
  msg(currentLocale()==='es'?`Completa la ecuación: ${target.length} casillas.`:`Complete the equation: ${target.length} tiles.`);
  return;
 }
 if(!validEquation(guess)){
  msg(currentLocale()==='es'?'Esta no es una ecuación válida. Prueba otra combinación.':'That is not a valid equation. Try another combination.');
  return;
 }
 const g=guess;
 paint(g,row);
 const solved=g===target;
 row++;
 const key=gameKey();
 const previous=quickMode?{}:(state.games[key]||{});
 if(!quickMode)state.games[key]={...previous,guesses:[...(previous.guesses||[]),g],row,over:solved||row>=6};
 if(solved||row>=6){
  over=true;
  if(quickMode){
   if(solved)quickSolved++; else quickFailed++;
   guess='';
   setTimeout(()=>{if(quickMode&&quickRemaining()>0){row=0;over=false;init()}else if(quickMode)finishQuickGame()},420);
   return;
  }
  if(!state.practice){
   recordMathVoroProgress(solved,mode,row);
   state.played++;
   if(solved){
    state.wins++;
    state.streak++;
    state.maxStreak=Math.max(state.maxStreak,state.streak);
    state.dist[row-1]++;
   }else state.streak=0;
   save();
  }
  setTimeout(()=>summary(solved),550);
 }else{
  guess='';
  save();
  $('#attemptLabel').textContent=attemptText(row+1);
 }
}
async function copyText(text){
 if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text);return true}
 const area=document.createElement('textarea');
 area.value=text;area.style.position='fixed';area.style.opacity='0';
 document.body.append(area);area.select();
 const ok=document.execCommand('copy');
 area.remove();
 if(!ok)throw new Error('Copy failed');
 return true;
}
function msg(t){$('#message').textContent=t;setTimeout(()=>$('#message').textContent='',2800)}
function quickRemaining(){return Math.max(0,60-Math.floor((Date.now()-quickStartedAt)/1000))}
function updateQuickTimerDisplay(){
 const el=$('#quickTimer');if(!el)return;
 const remaining=quickRemaining();
 const label=currentLocale()==='es'?`Tiempo: ${remaining} s`:`Time: ${remaining}s`;
 el.textContent=quickMode?label:'';
 el.classList.toggle('urgent',quickMode&&remaining<=10);
}
function startQuickGame(){
 window.mathVoroExitSpotFlaw?.();
 clearInterval(quickTimerHandle);
 quickMode=true;state.practice=false;$('#practiceToggle').checked=false;
 quickSolved=0;quickFailed=0;quickLastTarget='';quickUsedTargets.clear();
 quickSessionKey=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
 quickStartedAt=Date.now();guess='';row=0;over=false;
 $('#modal').classList.add('hidden');
 $$('.tab').forEach(x=>x.classList.remove('active'));
 $('#quickPlay').classList.add('active');
 init();updateQuickTimerDisplay();
 quickTimerHandle=setInterval(()=>{updateQuickTimerDisplay();if(quickRemaining()<=0)finishQuickGame()},250);
}
window.mathVoroStopQuickMode=function(){
 clearInterval(quickTimerHandle);quickTimerHandle=null;quickMode=false;
 $('#quickTimer').textContent='';$('#quickTimer').classList.remove('urgent');
 $('#quickPlay').classList.remove('active');$('#modal').classList.add('hidden');
};
function finishQuickGame(){
 if(!quickMode||over&&quickRemaining()<=0&&$('#modal').classList.contains('hidden')===false)return;
 clearInterval(quickTimerHandle);quickTimerHandle=null;over=true;
 const es=currentLocale()==='es';
 $('#quickTimer').textContent=es?'Tiempo agotado':"Time's up";
 $('#modalBody').innerHTML=`<p class="eyebrow">${es?'RETO RÁPIDO':'QUICK CHALLENGE'}</p><h2>${es?'¡Fin del reto rápido!':'Quick challenge complete!'}</h2><p>${es?`Resolviste <strong>${quickSolved}</strong> acertijos en 60 segundos.`:`You solved <strong>${quickSolved}</strong> puzzles in 60 seconds.`}</p><div class="summary-grid"><div><b>${quickSolved}</b><span>${es?'Resueltos':'Solved'}</span></div><div><b>${quickFailed}</b><span>${es?'Sin resolver':'Missed'}</span></div></div><div class="share-row"><button class="primary" id="quickAgain">${es?'Jugar de nuevo':'Play again'}</button><button class="secondary" id="quickBack">${es?'Volver al reto diario':'Back to Daily'}</button></div>`;
 $('#modal').classList.remove('hidden');
 $('#quickAgain').onclick=startQuickGame;
 $('#quickBack').onclick=()=>{$('#modal').classList.add('hidden');quickMode=false;$$('.tab').forEach(x=>x.classList.toggle('active',x.dataset.mode===mode));init();$('#quickTimer').textContent=''};
}
function save(){
 localStorage.setItem('cipherState',JSON.stringify(state));
 saveNamedPlayerStats(localStorage.getItem(LAST_PLAYER_KEY)||localStorage.getItem('mathvoroDisplayName'));
 updateStats();
 renderPlayerProfile();
 renderMathVoroExtras();
}
function updateStats(){
 $('#streak').textContent=state.streak;
 $('#winRate').textContent=state.played?Math.round(state.wins/state.played*100)+'%':'0%';
}
function summary(win){
 const es=currentLocale()==='es';
 const title=win?(es?'¡Bien hecho! Descifraste la ecuación.':'Well done! You cracked the cipher.'):(es?'¡Buen intento!':'Great try!');
 const eyebrow=win?(es?'¡LOGRADO!':'SUCCESS'):(es?'RONDA COMPLETADA':'ROUND COMPLETE');
 const sharePreview=sharePattern();
 $('#modalBody').innerHTML=`<p class="eyebrow">${eyebrow}</p><h2>${title}</h2><p>${es?'La ecuación correcta era':'The correct equation was'} <strong>${target}</strong></p><pre class="share-grid-preview" aria-label="${es?'Cuadrícula de resultado':'Result grid'}">${sharePreview}</pre><div class="summary-grid"><div><b>${row}</b><span>${es?'Intentos':'Attempts'}</span></div><div><b>${state.streak}</b><span>${es?'Racha':'Streak'}</span></div><div><b>${state.played}</b><span>${es?'Partidas':'Played'}</span></div></div><div class="share-row"><button class="primary" id="share">${es?'Compartir resultado':'Share Result'}</button><button class="secondary" id="challenge">${es?'Retar a un amigo':'Challenge a friend'}</button></div>`;
 $('#modal').classList.remove('hidden');
 $('#share').onclick=async()=>{
  const text=buildShareText(win);
  try{
   await copyText(text);
   showCopyToast(es?'¡Copiado!':'Copied!');
  }catch{
   showCopyToast(es?'No se pudo copiar. Inténtalo de nuevo.':'Copy failed. Please try again.');
  }
 };
 $('#challenge').onclick=()=>{
  const email=prompt(es?'Escribe el correo electrónico de tu amigo:':"Enter your friend's email address:");
  if(!email)return;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){
   msg(es?'Correo electrónico no válido.':'Invalid email address.');
   return;
  }
  const url=new URL(location.href);
  url.searchParams.set('challengeDate',dateKey);
  url.searchParams.set('mode',mode);
  const subject=encodeURIComponent(es?'Reto MathVoro':'MathVoro Challenge');
  const body=encodeURIComponent(es?`¡Te reto a resolver el mismo acertijo de MathVoro!\nAbre el enlace y empieza a jugar:\n${url.toString()}`:`I challenge you to solve the same MathVoro puzzle!\nOpen the link and start playing:\n${url.toString()}`);
  location.href=`mailto:${email.trim()}?subject=${subject}&body=${body}`;
 };
}
$$('.tab').forEach(b=>b.onclick=()=>{window.mathVoroExitSpotFlaw?.();clearInterval(quickTimerHandle);quickTimerHandle=null;quickMode=false;$('#quickTimer').textContent='';$('#quickPlay').classList.remove('active');$$('.tab').forEach(x=>x.classList.remove('active'));b.classList.add('active');mode=b.dataset.mode;state.mode=mode;guess='';row=0;over=false;init()});
$('#quickPlay').onclick=startQuickGame;
$('#practiceToggle').onchange=e=>{window.mathVoroExitSpotFlaw?.();clearInterval(quickTimerHandle);quickTimerHandle=null;quickMode=false;$('#quickTimer').textContent='';$('#quickPlay').classList.remove('active');state.practice=e.target.checked;if(state.practice){delete state.games[gameKey()];localStorage.setItem('cipherState',JSON.stringify(state))}guess='';row=0;over=false;init()};
$('#newRound').onclick=()=>{window.mathVoroExitSpotFlaw?.();clearInterval(quickTimerHandle);quickTimerHandle=null;quickMode=false;$('#quickTimer').textContent='';$('#quickPlay').classList.remove('active');state.practice=true;$('#practiceToggle').checked=true;delete state.games[gameKey()];localStorage.setItem('cipherState',JSON.stringify(state));guess='';row=0;over=false;init()};
$('#closeModal').onclick=()=>$('#modal').classList.add('hidden');
$('#helpBtn').onclick=()=>{msg(currentLocale()==='es'?'Verde: símbolo correcto en su lugar. Ámbar: existe en otra posición. Gris: no aparece en la ecuación.':'Green: right symbol in the right spot. Amber: in the equation, wrong spot. Slate: not in the equation.')};
$('#hintBtn').onclick=()=>{
 const es=currentLocale()==='es';
 if(over){msg(es?'Esta ronda ya terminó.':'This round has ended.');return}
 if(mathVoroHintUsed){msg(es?'Ya usaste la pista de esta ronda.':"You already used this round's hint.");return}
 mathVoroHintUsed=true;
 if(!quickMode&&!state.practice){const saved=state.games[gameKey()]||{};saved.hintUsed=true;state.games[gameKey()]=saved;localStorage.setItem('cipherState',JSON.stringify(state))}
 msg((es?'Empieza con este símbolo: ':'Start with this symbol: ')+target[0]);
};
window.onkeydown=e=>{const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable))return;if(e.key==='Enter')press('enter');else if(e.key==='Backspace')press('back');else if('0123456789+-*/='.includes(e.key))press(e.key)};
const cookieBtn=$('#acceptCookie');
if(cookieBtn)cookieBtn.onclick=()=>{localStorage.setItem('cookieOk','1');$('#cookie')?.remove()};
if(localStorage.getItem('cookieOk'))$('#cookie')?.remove();

function restoreLocalPlayerProfile(){
 try{
  restoreNamedPlayerStats();
  updateStats();
  renderPlayerProfile();
 }catch(error){console.warn('Local player profile restore failed:',error)}
}
restoreLocalPlayerProfile();
renderMathVoroExtras();
renderMathVoroProgress();
init();
$$('.tab').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
window.addEventListener('load',restoreLocalPlayerProfile);
window.addEventListener('pageshow',restoreLocalPlayerProfile);
window.mathvoroRefreshLocalizedUI=function(){
 lang=currentLocale();
 renderKeypad();
 renderPlayerProfile();
 renderMathVoroExtras();
 renderMathVoroProgress();
};
if(window.mathvoroSetLanguage)window.mathvoroSetLanguage(currentLocale());
