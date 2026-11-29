'use strict';
(() => {
const {W,H,PY,MAIN_LAST,LAST_STAGE,stages,items,itemMap,cap,playerSize,playerInset,surgeName}=Zeni,$=id=>document.getElementById(id);
const c=$('field'),ctx=c.getContext('2d'),art={};
function artPath(id){if(id===150)return 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/150.png';if(['choice-scarf','rocky-helmet','metronome','expert-belt'].includes(id))return 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/'+id+'.png';return 'assets/'+id+'.png?v=0.3.2'}
for(const id of new Set(stages.flatMap(s=>[s.player,s.enemy]))){const im=new Image();im.src=artPath(id);art[id]=im}
let data=Zeni.load(localStorageSafe()),selected=data.next,g=null,drag=null,aim=null,paused=false,buttons=new Set(),last=null,tapUntil=0,flash=0,reported=false;
function localStorageSafe(){try{return window.localStorage}catch{return null}}
let admin=null,ac=null,sound=false;
function tone(f,len=.09,vol=.06,type='sine'){if(!sound||!ac)return;try{const o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,ac.currentTime);o.frequency.exponentialRampToValueAtTime(f*.72,ac.currentTime+len);v.gain.setValueAtTime(vol,ac.currentTime);v.gain.exponentialRampToValueAtTime(.001,ac.currentTime+len);o.connect(v).connect(ac.destination);o.start();o.stop(ac.currentTime+len)}catch{}}
$('sound').onclick=()=>{try{if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C()}sound=!sound;if(sound){ac.resume().catch(()=>{});tone(640)}$('sound').setAttribute('aria-pressed',sound)}catch{}};
function persist(){if(admin)return;try{localStorageSafe().setItem(Zeni.SAVE,JSON.stringify(data))}catch{}}
function say(t){$('announce').textContent=t}
function show(id,on){$(id).hidden=!on}
$('adminForm').onsubmit=e=>{
e.preventDefault();const pass=$('adminPass');const ok=pass.value.toLowerCase()==='daiki';pass.value='';show('adminError',!ok);if(!ok){pass.focus();return}
admin={normal:data,selected};data=Zeni.fresh();data.next=stages.length-1;data.pts=0;
data.owned=Object.fromEntries(items.map(i=>[i.id,1]));$('adminInvincible').checked=false;
show('adminForm',false);show('adminOptions',true);closeReset();show('adminResetResult',false);drawHome();say('管理者モード。通常のセーブには影響しません。');
};
$('adminExit').onclick=()=>{
if(!admin)return;data=admin.normal;selected=admin.selected;admin=null;
show('adminForm',true);show('adminOptions',false);show('adminBadge',false);$('adminPanel').open=false;home();say('ふつうのプレイに戻りました。');
};
function closeReset(){show('adminResetWarning',false);show('adminReset',true)}
$('adminReset').onclick=()=>{
if(!admin)return;show('adminReset',false);show('adminResetResult',false);show('adminResetWarning',true);$('adminResetCancel').focus();
};
$('adminResetCancel').onclick=()=>{closeReset();$('adminReset').focus()};
$('adminResetConfirm').onclick=()=>{
if(!admin||$('adminResetWarning').hidden)return;
const out=$('adminResetResult');
try{
const store=localStorageSafe();if(!store)throw new Error('Storage unavailable');store.removeItem(Zeni.SAVE);
admin.normal=Zeni.fresh();admin.selected=admin.normal.next;
out.textContent='本編を最初の状態に戻したよ。';
}catch{out.textContent='本編をリセットできなかったよ。'}
closeReset();show('adminResetResult',true);$('adminReset').focus();
};
function resetInput(){drag=null;aim=null;buttons.clear();tapUntil=0}
function home(){document.documentElement.classList.remove('in-battle');g=null;paused=false;resetInput();show('battle',false);show('home',true);show('cover',false);drawHome();window.scrollTo(0,0)}
function drawHome(){const s=stages[selected];$('points').textContent=admin?'テスト':data.pts;$('duel').style.setProperty('--scene',s.tone[2]);$('chapter').textContent=selected>MAIN_LAST?'ひみつバトル '+(selected-MAIN_LAST)+' / '+(LAST_STAGE-MAIN_LAST)+'　'+s.name:'ステージ '+(selected+1)+' / '+(MAIN_LAST+1)+'　'+s.name;
for(const [img,name,id] of [['player','playerName',s.player],['boss','bossName',s.enemy]]){$(img).src=artPath(id);$(name).textContent=img==='player'?s.form:s.boss}
$('tip').textContent=s.tip;$('start').textContent=admin?'テストバトルへ':(selected<data.next||data.stars[selected]>0)?'もういちど たたかう':'バトルへ';
const stack=$('stages');stack.replaceChildren();
stages.forEach((st,i)=>{if(i>MAIN_LAST&&i>data.next)return;const b=document.createElement('button');b.className='stageBtn'+(i===selected?' active':'');b.disabled=i>data.next;b.setAttribute('aria-pressed',i===selected);b.setAttribute('aria-label',st.name+(b.disabled?'：未解放':''));b.textContent=i>MAIN_LAST?'ひみつ'+(i-MAIN_LAST):'第'+(i+1)+'戦';const a=document.createElement('span');a.textContent=admin?'テスト':i<data.next||data.stars[i]>0?'クリア':b.disabled?'🔒':'ちょうせん';b.append(a);if(data.stars[i]){const stars=document.createElement('span');stars.textContent='★'.repeat(data.stars[i])+'☆'.repeat(3-data.stars[i]);b.append(stars)}b.onclick=()=>{selected=i;drawHome()};stack.append(b)});
$('heldName').textContent=itemMap[data.held]?.name??'なし';$('healName').textContent=data.heal?itemMap[data.heal].name+' ×'+data.owned[data.heal]:'なし';drawShop()}
function drawShop(){const el=$('items');el.replaceChildren();
for(const kind of ['held','heal']){const section=document.createElement('div');section.className='shopGroup';section.id=kind+'Shop';const title=document.createElement('h3');title.textContent=kind==='held'?'もちもの（1つ）':'かいふく（1つ）';section.append(title);
for(const i of items.filter(a=>a.kind===kind)){const row=document.createElement('div');row.className='item';const im=new Image();im.alt='';im.src=artPath(i.id);im.onerror=()=>{im.onerror=null;im.replaceWith(Object.assign(document.createElement('span'),{textContent:({'choice-scarf':'🧣','rocky-helmet':'🪖','metronome':'🎵','expert-belt':'🥋'})[i.id]||'💧'}))};row.append(im);
const label=document.createElement('div'),n=document.createElement('b'),p=document.createElement('p');n.textContent=i.name;p.textContent=i.desc;label.append(n,p);row.append(label);const actions=document.createElement('div');actions.className='actions';const count=data.owned[i.id]||0;
if(count){const b=document.createElement('button');b.textContent=data[kind]===i.id?'はずす':kind==='heal'?'えらぶ ×'+count:'もちものに';b.setAttribute('aria-pressed',data[kind]===i.id);b.onclick=()=>{Zeni.equip(data,i.id);persist();drawHome();say(i.name+(data[kind]===i.id?'を選んだ':'をはずした'))};actions.append(b)}
if(!admin&&(kind==='heal'||!count)){const b=document.createElement('button');b.textContent=i.cost+' PT';b.setAttribute('aria-label',i.name+'を'+i.cost+'ポイントで買う');b.disabled=data.pts<i.cost||count>=30;b.onclick=()=>{if(Zeni.buy(data,i.id)){persist();drawHome();say(i.name+'を買った')}};actions.append(b)}row.append(actions);section.append(row)}
el.append(section)}}
function openShop(k){$('shop').open=true;$(k+'Shop')?.scrollIntoView({block:'nearest',behavior:'smooth'})}
$('loadoutHeld').onclick=()=>openShop('held');$('loadoutHeal').onclick=()=>openShop('heal');
function start(){if(selected>data.next)return;g=Zeni.battle(selected,data);g.noDamage=!!admin&&$('adminInvincible').checked;show('adminBadge',!!admin);reported=false;paused=false;last=null;flash=0;resetInput();show('home',false);document.documentElement.classList.add('in-battle');show('battle',true);show('cover',false);window.scrollTo(0,0);HUD();say(g.d.boss+'が あらわれた！')}
$('start').onclick=start;
function HUD(){if(!g)return;const d=g.d;$('bname').textContent=d.boss+'　'+Math.ceil(g.bhp)+' / '+d.hp;$('timer').textContent=Math.max(0,Math.ceil(d.time-g.time))+' 秒';
$('enemyBar').style.width=(g.bhp/d.hp*100)+'%';$('hpBar').style.width=(g.health/d.life*100)+'%';$('hp').textContent=g.health+' / '+d.life;$('pname').textContent='HP';$('ringPoints').textContent=g.ringScore+' PT';
const i=itemMap[g.heal];$('heal').textContent=i?(g.healed?'つかった':i.name+(i.auto?'（自動）':'')):'かいふくなし';$('heal').disabled=!i||i.auto||g.healed||g.health>=d.life||paused||g.mode!=='fight';
$('surgeName').textContent=surgeName(g.i);$('surgeState').textContent=g.surgeUsed?'はつどうずみ':Math.floor(g.charge)+'%';$('surgeBar').style.width=(g.surgeUsed?100:g.charge)+'%';$('surge').classList.toggle('used',g.surgeUsed);
$('pause').disabled=g.mode!=='fight'}
function result(label,title,msg,a,fa,b,fb){show('evolution',false);$('resultLabel').textContent=label;$('resultTitle').textContent=title;$('resultMsg').textContent=msg;$('resultMain').textContent=a;$('resultMain').onclick=fa;$('resultBack').textContent=b;$('resultBack').onclick=fb;show('cover',true);$('resultMain').focus({preventScroll:true})}
function pause(){if(!g||g.mode!=='fight'||paused)return;paused=true;resetInput();HUD();result('バトル','いちじていし','続けると同じところから再開。','さいかい',()=>{paused=false;last=null;show('cover',false);HUD()},'バトルをやめる',()=>{g.mode='loss';finish()})}
$('pause').onclick=pause;
function finish(){if(!g||reported)return;if(admin){
reported=true;resetInput();HUD();
result('管理者モード',g.mode==='win'?'テスト勝利':'テスト終了','通常のセーブは変わっていません。','もう一度テスト',start,'ステージえらび',home);return;
}const r=Zeni.settle(data,g);if(!r)return;tone(r.win?880:190,.38,.09,'triangle');reported=true;resetInput();persist();HUD();const i=g.i;
if(r.win&&i===MAIN_LAST)result('本編 ぜん6ステージ クリア！','ミュウツーに勝利！','＋'+r.points+' PT 獲得。'+(r.first?'ホウオウとの ひみつバトルが開いたよ。':''),'ひみつバトルへ',()=>{selected=MAIN_LAST+1;home()},'ステージえらび',home);
else if(r.win&&i===LAST_STAGE)result('ひみつバトル ぜんクリア！','メガレックウザに勝利！','＋'+r.points+' PT 獲得。好きなボスにいつでも再挑戦できるよ。','ステージえらび',home,'もういちど',start);
else if(r.win&&r.first&&i>MAIN_LAST)result('＋'+r.points+' PT',g.d.boss+'に勝利！','つぎの ひみつバトルが開いたよ。','つぎのバトルへ',()=>{selected=i+1;home()},'もういちど',start);
else if(r.win&&r.first&&i===MAIN_LAST-1){result('＋'+r.points+' PT','第6戦 解放！','つぎは ミュウツーだ！','つぎのステージへ',()=>{selected=i+1;home()},'もういちど',start)}
else if(r.win&&r.first){result('＋'+r.points+' PT','パワーアップ！',g.d.form+' → '+stages[i+1].form+'\n次のステージをセーブしたよ。','つぎのステージへ',()=>{selected=i+1;home()},'このボスに再挑戦',start);$('fromForm').src=artPath(g.d.player);$('toForm').src=artPath(stages[i+1].player);$('fromForm').alt=g.d.form;$('toForm').alt=stages[i+1].form;show('evolution',true)}
else if(r.win)result('＋'+r.points+' PT','ボスに勝った！','ポイントを持ち帰ったよ。','ステージえらび',home,'もういちど',start);
else result('＋'+r.points+' PT',g.health<=0?'もういっかい！':g.time>=g.d.time?'タイムアップ':'バトルしゅうりょう','ポイントは持ち帰ったよ。同じボスに再挑戦できる。','このボスに再挑戦',start,'ショップへ',()=>{home();openShop('held')})}
$('heal').onclick=()=>{if(g&&!paused&&Zeni.heal(g,true)){tone(760,.18);HUD()}};
// Stop Safari’s touch scroll / rubber-band outside the canvas too, only during battle.
document.addEventListener('touchmove',e=>{
  if(g && !(e.target instanceof Element && e.target.closest('#cover .result')) && e.cancelable)e.preventDefault();
},{passive:false});
// Claim touches that start on the playfield, without taking over Safari's screen edges.
c.addEventListener('touchstart',e=>{
  if(g&&!paused&&g.mode==='fight'&&e.cancelable)e.preventDefault();
},{passive:false});
function updateAim(e){const r=c.getBoundingClientRect(), inset=playerInset(g.i);if(r.width>0)aim=cap((e.clientX-r.left)*W/r.width,inset,W-inset)}
c.addEventListener('pointerdown',e=>{if(!g||paused||g.mode!=='fight'||drag!==null)return;e.preventDefault();drag=e.pointerId;try{c.setPointerCapture(e.pointerId)}catch{}updateAim(e)});
c.addEventListener('pointermove',e=>{if(drag===e.pointerId)updateAim(e)});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(ev,e=>{if(drag===e.pointerId){drag=null;aim=null}});
const key={ArrowLeft:'left',ArrowRight:'right'};window.addEventListener('keydown',e=>{if(!g||g.mode!=='fight'||paused||e.target.tagName==='BUTTON')return;if(key[e.key]){e.preventDefault();buttons.add(key[e.key]);if(e.key===' ')tapUntil=performance.now()+95}else if(e.key==='Escape')pause()});
window.addEventListener('keyup',e=>buttons.delete(key[e.key]));window.addEventListener('blur',resetInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function oval(x,y,rx,ry,fill){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
function sprite(id,x,y,sz,flop){const a=art[id];if(a?.complete&&a.naturalWidth){ctx.save();ctx.translate(x,y);if(flop)ctx.scale(-1,1);ctx.drawImage(a,-sz/2,-sz/2,sz,sz);ctx.restore()}else{oval(x,y,sz*.26,sz*.25,flop?'#69dcfa':'#fb976e');oval(x,y-3,sz*.15,sz*.14,flop?'#13738a':'#b85547')}}
function render(){if(!g)return;const r=c.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,2),w=Math.round(r.width*d),h=Math.round(r.height*d);if(!w||!h)return;if(c.width!==w||c.height!==h){c.width=w;c.height=h}ctx.setTransform(w/W,0,0,h/H,0,0);
const q=ctx.createLinearGradient(0,0,0,H);q.addColorStop(0,g.d.tone[0]);q.addColorStop(.64,g.d.tone[1]);q.addColorStop(1,g.d.tone[2]);ctx.fillStyle=q;ctx.fillRect(0,0,W,H);
ctx.lineWidth=1.3;for(let y=33;y<H;y+=25){ctx.beginPath();for(let x=0;x<=W;x+=5){const a=y+3.7*Math.sin(x/21+y/12+g.time);if(x)ctx.lineTo(x,a);else ctx.moveTo(x,a)}ctx.strokeStyle='#c0faff24';ctx.stroke()}
ctx.fillStyle='#d6fbff16';ctx.fillRect(0,PY+18,W,2);oval(g.x,PY+18,26+g.i*4,5,'#05152590');
for(const a of g.warnings){const p=a.t>0?1-a.t/a.max:1;ctx.fillStyle=a.t>0?'rgba(255,133,75,'+(.15+p*.32)+')':'#ffa356ad';ctx.fillRect(a.x-a.w/2,0,a.w,H);ctx.strokeStyle=a.t>0?(a.heavy?'#ff7f9a':'#ffd180'):'#fff5ae';ctx.lineWidth=1.7;ctx.setLineDash(a.t>0?[6,5]:[]);ctx.strokeRect(a.x-a.w/2,1,a.w,H-2);ctx.setLineDash([]);if((a.heavy||a.label)&&a.t>0){ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 17px system-ui';ctx.fillText(a.label||'大わざ！',cap(a.x,87,W-87),300)}}
sprite(g.d.enemy,g.bx,g.by-4,([92,105,123,130,158][g.i]??135),false);
for(const a of g.rings){ctx.beginPath();ctx.arc(a.x,a.y,a.r,0,Math.PI*2);ctx.lineWidth=5;ctx.strokeStyle=a.gold?'#ffd964':'#f97c93';ctx.stroke();ctx.lineWidth=4;ctx.strokeStyle='#fff1cb';for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(a.x,a.y,a.r,(i+.1)*Math.PI*.5,(i+.34)*Math.PI*.5);ctx.stroke()}}
for(const a of g.shots){oval(a.x,a.y,a.r,a.r*1.8,'#8deaff');oval(a.x-1,a.y-3,a.r*.45,a.r*.72,'#e7ffff')}
for(const a of g.enemy){const blue=g.i===3;oval(a.x,a.y,a.r+2,a.r+3,g.d.shotColor??(g.i===MAIN_LAST?'#b46cff':blue?'#6c8dff':'#f97451'));oval(a.x,a.y-1,a.r*.55,a.r*.72,blue?'#beebff':'#fff2a0')}
if(g.inv===0||Math.floor(g.time*18)%2===0)sprite(g.d.player,g.x,PY-9,playerSize(g.i),true);
for(const a of g.fx){if(a.text){ctx.font='bold 17px system-ui';ctx.textAlign='center';ctx.strokeStyle='#092439';ctx.lineWidth=3;ctx.strokeText(a.text,a.x,a.y);ctx.fillStyle=a.c;ctx.fillText(a.text,a.x,a.y)}else oval(a.x,a.y,7*a.life/.18,7*a.life/.18,a.c)}
if(flash>0){ctx.strokeStyle='#bafaff';ctx.lineWidth=35*flash;ctx.beginPath();ctx.moveTo(g.x,PY);ctx.lineTo(g.bx,g.by);ctx.stroke();ctx.fillStyle='rgba(102,237,255,'+flash*2+')';ctx.fillRect(0,0,W,H);ctx.font='bold 22px system-ui';ctx.textAlign='center';ctx.strokeStyle='#092439';ctx.lineWidth=4;ctx.strokeText(surgeName(g.i)+'！',W/2,210);ctx.fillStyle='#f0fcff';ctx.fillText(surgeName(g.i)+'！',W/2,210)}else if(g.time<1.5){ctx.fillStyle='#fff';ctx.font='bold 22px system-ui';ctx.textAlign='center';ctx.fillText(g.d.boss+' 登場！',W/2,210)}}
let lastHud=0;
function frame(t){if(last===null)last=t;const dt=Math.min(.045,(t-last)/1000);last=t;if(g&&!paused&&g.mode==='fight'){
const dir=Number(buttons.has('right'))-Number(buttons.has('left'));const oldHP=g.health,score=g.ringScore,used=g.surgeUsed;Zeni.step(g,dt,{x:aim,dir,fire:drag!==null||buttons.has('fire')||tapUntil>t});if(!used&&g.surgeUsed){flash=.65;tone(480,.22,.09,'triangle');say(surgeName(g.i)+'が はつどう！');HUD()}if(g.health<oldHP)tone(150,.16,.06,'triangle');if(g.ringScore!==score)tone(g.ringScore-score===9?990:680);
if(g.mode!=='fight')finish();if(t-lastHud>=80){HUD();lastHud=t}flash=Math.max(0,flash-dt)}
render();requestAnimationFrame(frame)}
home();requestAnimationFrame(frame);
})();
