'use strict';
const Zeni = (() => {
const W=360,H=440,PY=375, SAVE='zenigame-water-campaign-v1';
// Shared by the renderer and both input paths, so even the largest form stays visible.
const playerSize=i=>[58,63,71,80,98][i]??98;
const playerInset=i=>playerSize(i)/2+2;
const surgeName=i=>i<2?'ハイドロポンプ':'ハイドロカノン';
const stages=[
 {name:'水辺の広場',form:'ゼニガメ',player:7,boss:'ヒトカゲ',enemy:4, hp:70,time:36,life:100, damage:11,cd:.24,power:3.5,spread:[0],speed:18,interval:2.5, bonus:55,tip:'オレンジ色の弾をよけて、水弾を当てよう。',tone:['#0c4160','#092a40','#299abb']},
 {name:'あつい岩場',form:'カメール',player:8,boss:'リザード',enemy:5,hp:172,time:41,life:108,damage:14,cd:.22,power:4.2,spread:[-.045,.045],speed:30,interval:2.08,bonus:80,tip:'光った場所から火柱が上がるよ。',tone:['#603b43','#242335','#d38473']},
 {name:'ゆうやけ海岸',form:'カメックス',player:9,boss:'リザードン',enemy:6,hp:324,time:46,life:117,damage:18,cd:.23,power:6.1,spread:[-.08,.08],speed:38,interval:1.78,bonus:120,tip:'扇形の弾は、弾と弾のすき間を通ろう。',tone:['#58416a','#232443','#ad76ad']},
 {name:'蒼炎のとりで',form:'メガカメックス',player:10036,boss:'メガリザードンX',enemy:10034,hp:420,time:49,life:126,damage:21,cd:.28,power:12,spread:[0],speed:45,interval:1.69,bonus:170,tip:'青い弾と火柱が交互にくる。予告が出たら移動！',tone:['#232c69','#161c3c','#6476dc']},
 {name:'キョダイ決戦',form:'カメックス（キョダイマックス）',player:10197,boss:'リザードン（キョダイマックス）',enemy:10196,hp:750,time:55,life:140,damage:23,cd:.25,power:7.5,spread:[-.095,0,.095],speed:32,interval:1.63,bonus:250,tip:'HPが半分になると猛攻。赤い帯の大技は必ずよけよう！',tone:['#6b234b','#271d41','#fa657e']},
 {name:'サイコ決戦',form:'カメックス（キョダイマックス）',player:10197,boss:'ミュウツー',enemy:150,hp:930,time:55,life:140,damage:27,cd:.25,power:7.5,spread:[-.095,0,.095],speed:45,interval:1.45,bonus:400,tip:'紫の弾とサイコ攻撃をよけよう！ HPが半分になると猛攻！',tone:['#35205f','#17132d','#9d69e8']},
 {name:'にじの塔',form:'カメックス（キョダイマックス）',player:10197,boss:'ホウオウ',enemy:250,hp:1040,time:62,life:140,damage:29,cd:.25,power:7.5,spread:[-.095,0,.095],speed:34,interval:1.41,bonus:500,tip:'せいなるほのおの予告を見て、火柱から離れよう！',tone:['#782b39','#301824','#e89445'],shotColor:'#ff8d56'},
 {name:'うずまく海',form:'カメックス（キョダイマックス）',player:10197,boss:'ルギア',enemy:249,hp:1160,time:66,life:140,damage:31,cd:.25,power:7.5,spread:[-.095,0,.095],speed:43,interval:1.37,bonus:650,tip:'エアロブラストのあと、風の弾が広がるよ。',tone:['#295f8a','#141d42','#64b6e8'],shotColor:'#82cbff'},
 {name:'天空の決戦',form:'カメックス（キョダイマックス）',player:10197,boss:'メガレックウザ',enemy:10079,hp:1350,time:72,life:140,damage:33,cd:.25,power:7.5,spread:[-.095,0,.095],speed:47,interval:1.32,bonus:850,tip:'ガリョウテンセイの赤い帯には気をつけよう！',tone:['#153e35','#102329','#71aa52'],shotColor:'#adf881'}
];
const MAIN_LAST=5,LAST_STAGE=stages.length-1;
const items=[
 {id:'mystic-water',name:'しんぴのしずく',kind:'held',cost:250,desc:'水弾のダメージが1.2倍。'},
 {id:'choice-scarf',name:'こだわりスカーフ',kind:'held',cost:200,desc:'移動速度が1.5倍。'},
 {id:'rocky-helmet',name:'ゴツゴツメット',kind:'held',cost:300,desc:'敵の攻撃を受けるとボスに反撃ダメージ。'},
 {id:'leftovers',name:'たべのこし',kind:'held',cost:350,desc:'7秒ごとに最大HPの約1/16を回復する。'},
 {id:'metronome',name:'メトロノーム',kind:'held',cost:400,desc:'水弾の発射間隔が25%短くなる。'},
 {id:'oran-berry',name:'オレンのみ',kind:'heal',cost:20,amount:10,auto:true,desc:'HPが半分以下になると自動でHPを10回復。'},
 {id:'sitrus-berry',name:'オボンのみ',kind:'heal',cost:50,amount:.25,auto:true,desc:'HPが半分以下になると自動で最大HPの1/4を回復。'},
 {id:'potion',name:'キズぐすり',kind:'heal',cost:30,amount:20,desc:'バトル中「かいふく」でHPを20回復。'},
 {id:'super-potion',name:'いいキズぐすり',kind:'heal',cost:80,amount:60,desc:'バトル中「かいふく」でHPを60回復。'}
];
items.push({id:'expert-belt',name:'たつじんのおび',kind:'held',cost:450,desc:'必殺技ゲージが1.5倍たまりやすい。'});
const itemMap=Object.fromEntries(items.map(x=>[x.id,x]));
const cap=(x,a,b)=>Math.min(b,Math.max(a,x)), int=(x,m)=>Number.isFinite(x)?cap(Math.floor(x),0,m):0;
function fresh(){return {campaignRevision:2,next:0,pts:24,held:null,heal:null,owned:{'oran-berry':1},best:stages.map(()=>0),stars:stages.map(()=>0),clear:false}}
function clean(d){if(!d||typeof d!=='object')return fresh();d={...d,owned:{...d.owned}};for(const [old,id] of Object.entries({'quick-claw':'choice-scarf','focus-sash':'rocky-helmet','eviolite':'metronome'})){if(d.owned[old])d.owned[id]=1;if(d.held===old)d.held=id}const s=fresh(), legacy=d.campaignRevision!==2, previous=int(d.next,LAST_STAGE);s.pts=int(d.pts,999999);
s.stars=stages.map((_,i)=>legacy&&i>MAIN_LAST?0:int(d.stars?.[i],3));
s.best=stages.map((_,i)=>legacy&&i>MAIN_LAST?0:int(d.best?.[i],999999));
s.clear=s.stars[MAIN_LAST]>0||previous>MAIN_LAST;
s.next=s.clear?(legacy?MAIN_LAST+1:Math.max(previous,MAIN_LAST+1)):Math.max(previous,legacy&&d.clear&&previous===MAIN_LAST-1?MAIN_LAST:0);
if(s.clear&&!s.stars[MAIN_LAST])s.stars[MAIN_LAST]=1;s.owned={};for(const i of items){const n=int(d.owned?.[i.id],i.kind==='held'?1:30);if(n)s.owned[i.id]=n}for(const k of ['held','heal'])if(itemMap[d[k]]?.kind===k&&s.owned[d[k]])s[k]=d[k];return s}
function load(store){try{return clean(JSON.parse(store.getItem(SAVE)))}catch{return fresh()}}
function buy(s,id){const i=itemMap[id];if(!i||s.pts<i.cost||(s.owned[id]||0)>=(i.kind==='held'?1:30))return false;s.pts-=i.cost;s.owned[id]=(s.owned[id]||0)+1;if(!s[i.kind])s[i.kind]=id;return true}
function equip(s,id){const i=itemMap[id];if(!i||!s.owned[id])return false;s[i.kind]=s[i.kind]===id?null:id;return true}
function battle(i,s,random=Math.random){const d=stages[i];return {i,d,x:W/2,bx:W/2,by:116,mode:'fight',time:0,cool:0,atk:1.2,ringAt:.8,moveDir:1,inv:0,health:d.life,bhp:d.hp,ringScore:0,shots:[],enemy:[],rings:[],warnings:[],fx:[],seq:0,held:s.owned[s.held]?s.held:null,heal:s.owned[s.heal]?s.heal:null,healed:false,sash:false,tick:7,charge:0,surgeUsed:false,hits:0,random}}
function heal(g,manual){const i=itemMap[g.heal];if(g.mode!=='fight'||!i||g.healed||g.health<=0||g.health>=g.d.life||Boolean(i.auto)===manual)return false;const n=i.amount<1?Math.floor(g.d.life*i.amount):i.amount;g.health=Math.min(g.d.life,g.health+n);g.healed=true;g.fx.push({x:g.x,y:PY-30,life:.8,text:'+'+n,c:'#8bffb3'});return true}
function hurt(g,n){if(g.noDamage||g.inv>0)return;g.hits++;g.health=Math.max(0,g.health-n);if(g.held==='rocky-helmet'&&g.health>0){const p=Math.ceil(g.d.hp*.04);g.bhp=Math.max(0,g.bhp-p);g.fx.push({x:g.bx,y:g.by,life:.7,text:'−'+p,c:'#ffd180'})}g.inv=.68;g.fx.push({x:g.x,y:PY-25,life:.75,text:'−'+n,c:'#ffaf9a'});if(g.health>0&&g.health<=g.d.life*.5)heal(g,false)}
function fire(g){if(g.cool>0)return;const d=g.d;g.cool=d.cd*(g.held==='metronome'?.75:1);
for(const a of d.spread){const speed=455;g.shots.push({x:g.x+a*85,y:PY-19,vx:a*speed,vy:-speed,r:g.i===3?9:g.i===4||g.i===5?8:5,p:d.power*(g.held==='mystic-water'?1.2:1)})}}
function pellet(g,a,spd,r=7){g.enemy.push({x:g.bx,y:g.by+18,vx:Math.sin(a)*spd,vy:Math.cos(a)*spd,r})}
function warn(g,x,w,t=.78,heavy=false,label=''){g.warnings.push({x:cap(x,w/2,W-w/2),w,t,max:t,hit:false,heavy,label})}
function attack(g){const d=g.d, n=g.seq++, aim=Math.atan2(g.x-g.bx,PY-g.by), s=g.i, rage=s===4&&g.bhp<d.hp/2;
if(s===0){pellet(g,aim,116,9)}
if(s===1){if(n%2===0)warn(g,g.x,48,.95);else for(const a of [-.18,0,.18])pellet(g,aim+a,132)}
if(s===2){for(const a of [-.52,-.26,0,.26,.52])pellet(g,aim*.6+a,145);if(n%3===2)warn(g,g.x,48,.86)}
if(s===3){if(n%2===0){warn(g,g.x,56,.82);warn(g,g.x<180?273:87,43,.96)}else for(const a of [-.48,-.24,0,.24,.48])pellet(g,aim*.84+a,176,8)}
if(s===4){if(n%9===7)warn(g,g.x,90,1.52,true);if(n%2===0||rage){warn(g,g.x,56,1);warn(g,g.x<180?278:82,46,1.15);if(rage&&n%3===0)warn(g,180,36,1.23)}if(n%2===1||rage)for(const a of [-.72,-.48,-.24,0,.24,.48,.72])pellet(g,aim*.75+a,rage?173:150,9)}
if(s===5){const fierce=g.bhp<d.hp/2; if(n%3===0){warn(g,g.x,70,.95);if(fierce)warn(g,g.x<180?270:90,60,1.15)}else{for(const a of [-.55,-.28,0,.28,.55]){pellet(g,aim+a,145+s*5,9);g.enemy[g.enemy.length-1].homing=n%3===1}if(fierce)warn(g,g.x,90,1.35,true)}}
const fierce=s>MAIN_LAST&&g.bhp<d.hp/2;
if(s===6){
 if(n%3===0){warn(g,g.x,67,1.02,false,'せいなるほのお');warn(g,g.x<180?272:88,51,1.23);if(fierce)warn(g,180,38,1.38)}
 else for(const a of [-.64,-.32,0,.32,.64])pellet(g,aim*.68+a,fierce?183:164,8);
}
if(s===7){
 if(n%3===0){warn(g,g.x,80,1.12,false,'エアロブラスト');if(fierce)warn(g,g.x<180?264:96,53,1.34)}
 else for(const a of [-.81,-.54,-.27,0,.27,.54,.81])pellet(g,aim*.55+a,n%3===1?183:140,8);
}
if(s===8){
 if(n%4===0){warn(g,g.x,100,1.34,true,'ガリョウテンセイ');if(fierce)warn(g,g.x<180?266:94,48,1.51)}
 else if(n%4===2){warn(g,g.x,58,.94);warn(g,g.x<180?288:72,50,1.16)}
 else for(const a of [-.68,-.45,-.22,0,.22,.45,.68])pellet(g,aim*.82+a,fierce?204:185,9);
}
g.atk=d.interval*((rage||s===MAIN_LAST&&g.bhp<d.hp/2)?.79:fierce?.86:1)}
function step(g,dt,input={}){if(g.mode!=='fight')return;g.time+=dt;g.inv=Math.max(0,g.inv-dt);g.cool=Math.max(0,g.cool-dt);
const speed=650*(g.held==='choice-scarf'?1.5:1), inset=playerInset(g.i);
const move=input.x!=null?cap(input.x-g.x,-speed*dt,speed*dt):(input.dir||0)*speed*dt;
g.x=cap(g.x+move,inset,W-inset);
const d=g.d;const amp=[62,87,105,108,74,95,82,101,112][g.i], freq=d.speed/40;g.bx=g.i===MAIN_LAST?W/2+95*Math.sin(Math.floor(g.time/2.4)*2.3):W/2+amp*Math.sin(g.time*freq);
g.by=111+8*Math.sin(g.time*2);fire(g);
g.atk-=dt;if(g.atk<=0)attack(g);
g.ringAt-=dt;if(g.ringAt<=0){g.ringAt=1.15+g.random()*.72;g.rings.push({x:30+g.random()*300,y:174+g.random()*105,r:13,gold:g.random()<.24,age:0,vx:(g.random()-.5)*32})}
for(const a of g.rings){a.x+=a.vx*dt;a.age+=dt;if(a.x<19||a.x>W-19)a.vx*=-1}
g.rings=g.rings.filter(a=>a.age<4.9);
for(let j=g.shots.length-1;j>=0;j--){const a=g.shots[j],old=a.y;a.x+=a.vx*dt;a.y+=a.vy*dt;
const r=g.rings.findIndex(o=>Math.abs(o.x-a.x)<o.r+a.r&&o.y>=a.y-o.r&&o.y<=old+o.r);
if(r>=0){const [k]=g.rings.splice(r,1);const p=k.gold?9:3;g.ringScore+=p;g.fx.push({x:k.x,y:k.y,text:'+'+p,life:.7,c:k.gold?'#ffe896':'#d5fbff'});g.shots.splice(j,1);continue}
const rad=[29,33,39,43,52][g.i]??46;if(Math.abs(a.x-g.bx)<rad+a.r&&g.by>=a.y-rad*.74&&g.by<=old+rad*.74){g.bhp=Math.max(0,g.bhp-a.p);if(!g.surgeUsed)g.charge=Math.min(100,g.charge+100*a.p/(g.d.hp*.45)*(g.held==='expert-belt'?1.5:1));g.fx.push({x:a.x,y:a.y,life:.18,c:'#b1f8ff'});g.shots.splice(j,1)}else if(a.y<0||a.x<0||a.x>W)g.shots.splice(j,1)}
if(g.bhp<=0){g.mode='win';return}
surge(g);
if(g.mode!=='fight')return;
for(let j=g.enemy.length-1;j>=0;j--){const a=g.enemy[j];if(a.homing)a.vx=cap(a.vx+(g.x-a.x)*dt*1.1,-110,110);a.x+=a.vx*dt;a.y+=a.vy*dt;if(Math.hypot(a.x-g.x,a.y-PY)<a.r+11){hurt(g,d.damage);g.enemy.splice(j,1)}else if(a.y>H+30||a.x<-55||a.x>W+55)g.enemy.splice(j,1)}
for(const a of g.warnings){a.t-=dt;if(a.t<=0&&!a.hit){a.hit=true;if(Math.abs(g.x-a.x)<a.w/2+5)hurt(g,a.heavy?d.life:d.damage+8)}}
g.warnings=g.warnings.filter(a=>a.t>-.24);
if(g.held==='leftovers'&&g.time>=g.tick){g.tick+=7;if(g.health>0)g.health=Math.min(d.life,g.health+Math.max(1,Math.floor(d.life/16)))}
for(const a of g.fx){a.life-=dt;if(a.text)a.y-=30*dt}g.fx=g.fx.filter(a=>a.life>0);
if(g.bhp<=0&&g.health>0)g.mode='win';else if(g.health<=0||g.time>=d.time)g.mode='loss'
}
function surge(g){if(g.mode!=='fight'||g.charge<100-1e-9||g.surgeUsed)return false;g.charge=0;g.surgeUsed=true;const p=Math.ceil(g.d.hp*.25);g.bhp=Math.max(0,g.bhp-p);g.enemy=[];g.fx.push({x:g.bx,y:g.by+15,life:.8,text:'−'+p,c:'#b1f8ff'});if(!g.bhp)g.mode='win';return true}
function settle(s,g){if(!['win','loss'].includes(g.mode)||g.settled)return null;g.settled=true;const win=g.mode==='win',first=win&&g.i===s.next&&(g.i<LAST_STAGE||!s.stars[g.i]);
const damage=Math.floor((1-g.bhp/g.d.hp)*(20+g.i*7)), points=g.ringScore+damage+(win&&g.hits===0?100:0)+(win?(first?g.d.bonus:Math.floor(g.d.bonus*.4)):0);s.pts=Math.min(999999,s.pts+points);
if(g.healed&&g.heal){s.owned[g.heal]=Math.max(0,(s.owned[g.heal]||0)-1);if(!s.owned[g.heal]&&s.heal===g.heal)s.heal=null}
if(win){s.stars[g.i]=Math.max(s.stars[g.i]||0,g.hits===0?3:g.health>=g.d.life*.5?2:1);if(first&&g.i<LAST_STAGE)s.next=g.i+1;if(g.i===MAIN_LAST)s.clear=true;}s.best[g.i]=Math.max(s.best[g.i],points);return {points,win,first,clear:s.clear}}
return {W,H,PY,MAIN_LAST,LAST_STAGE,SAVE,playerSize,playerInset,surgeName,stages,items,itemMap,cap,fresh,clean,load,buy,equip,battle,step,surge,heal,settle,hurt};
})();if(typeof module==='object')module.exports=Zeni;
