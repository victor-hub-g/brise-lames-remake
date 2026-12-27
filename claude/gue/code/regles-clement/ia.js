"use strict";
const Adversaire=(()=>{
 const {active,paths,preview,play,roles,x,y,visible,flow,maps}=Combat;
 const levels=['Deux joueurs','Facile','Normal','Difficile'];
 const dist=(a,b)=>Math.abs(x(a)-x(b))+Math.abs(y(a)-y(b));
 const tiles=Array.from({length:81},(_,i)=>i);
 const near=tiles.map(p=>tiles.filter(t=>dist(t,p)===1));
 const copy=s=>({...s,units:s.units.map(u=>({...u})),traps:s.traps.slice(),events:[]});

 // Distance to a living hero by walkable squares, even around a wall.
 function distances(s,a){
  const goals=[],blocked=new Set(maps[s.map].walls);
  for(const u of s.units)if(u.hp&&u!==a){
   if(u.team!==a.team&&u.role!==6)goals.push(u.p);
   else blocked.add(u.p);
  }
  return Combat.field(s,goals,t=>!blocked.has(t),30,Combat.climb(a));
 } function choices(s,steps,level){
  const u=active(s),out=[];
  if(u.mp&&steps.at(-1)?.[0]!=='move')for(const [p] of paths(s))out.push(['move',p]);
  if(u.items.includes(14)&&!u.resistFlow&&!u.anchor&&flow(s,u.p))out.push(['boots']);
  if(level>=2&&u.ap&&!u.anchor&&(Combat.rescueTarget(s,u)||flow(s,u.p)||s.units.some(v=>v.hp&&v.team!==u.team&&v.id>u.id&&[0,1,10].includes(v.role)&&dist(v.p,u.p)<=4)))out.push(['anchor']);
  const occupied=s.units.filter(v=>v.hp).map(v=>v.p);
  roles[u.role].skills.forEach((skill,n)=>{
   if(Combat.cooldown(u,n)||!u.spells[n]||skill[1]>u.ap)return;
   const ground=['blink','jump','area','trap','summon'].includes(skill[6]);
   for(const p of ground?tiles:occupied)if(preview(s,n,p)?.v)out.push([n,p]);
  });
  return out;
 }
 function value(s,id,d,level){
  const a=s.units[id],hard=level===3;
  if(s.winner!==null)return s.winner===a.team?10000:-10000;
  if(!a.hp)return -9000;
  // Favour attacks in long duels to break repeated healing cycles.
  let score=0,pressure=0,focus=0;
  const foes=s.units.filter(u=>u.hp&&u.team!==a.team&&u.role!==6);
  for(const u of s.units){
   const ally=u.team===a.team;
   if(!u.hp)continue;
   if(u.role===6){
    const pet=Combat.species(u),gap=Math.min(...s.units.filter(v=>v.hp&&v.team!==u.team&&v.role!==6).map(v=>dist(v.p,u.p)));
    const ready=gap<=pet.range+pet.mp;
    score+=(ally?1:-1)*(Math.min(16,u.hp*.47)+(ready?pet.damage*(hard?1.9:1.55):3)-gap*.4+(u.kind===7&&gap===1?6:0));continue;
   }
   score+=(ally?1:-1)*(u.hp*(ally ? (s.round>9 ? .45 : .9) : 1)+42+u.shield*(ally&&s.round>9 ? .3 : .76)-(u.mark?6:0));
   score+=(ally?1:-1)*(((u.boost||0)+(u.pass||0))*.8-(u.poison||0)*5);
   if(u.relayAP)score+=ally?4:-4;
   if(level>=2)score+=(ally?1:-1)*Combat.height(s,u.p)*1.5;
   if(!ally){
    const range=dist(a.p,u.p),los=visible(s,a.p,u.p);
    if(range<=Combat.reach(s,a,0,u.p)&&los)focus=3;
    if(hard){
     const reach=Combat.reach(s,u,0,a.p);
     if(range<=reach&&los)pressure+=u.role===1?10:4;
     else if(range<=reach+3)pressure+=2;
     score+=Math.max(0,20-u.hp)*.24;
    }
   }
  }
  for(const t of s.traps)if(t.team===a.team){
   const gap=Math.min(...foes.map(v=>dist(v.p,t.p)));
   score+=gap===1?5:gap===2?2:0;
  }
  const {dest:drift,hit}=Combat.driftInfo(s,a);
  const willDrift=drift!==a.p;
  if(level>=2&&hit)score-=a.hp+hit.delta===0?100: -hit.delta+hit.absorbed*.76;
  if(hard&&willDrift&&s.traps.some(t=>t.team!==a.team&&t.p===drift))score-=23;
  const position=level>=2&&willDrift?drift:a.p;
  if(level>=2&&Combat.sheltered(s,position)&&foes.some(v=>{
   const range=dist(v.p,position);
   return range>=2&&range<=Combat.skill(v,0)[3]+v.mp;
  }))score+=1.2;
  if(level>=2&&willDrift){
   if(s.traps.some(t=>t.team!==a.team&&t.p===drift))score-=15;
   if(foes.some(v=>dist(v.p,a.p)>1&&dist(v.p,drift)===1)&&a.role!==1)score-=4;
  }
  if(a.anchor&&foes.some(v=>v.id>id&&[0,1,10].includes(v.role)&&dist(a.p,v.p)<=3&&visible(s,v.p,a.p)))score+=1.2;
  if(a.role===8&&a.ap>=2&&a.spells[2])score+=a.charges*4;
  const gap=d[position]===30?Math.min(...foes.map(v=>dist(v.p,position))):d[position];
  const melee=a.role===1||a.role===4;
  score-=gap*(melee?2.3:1.35);
  if(hard&&!melee)score-=Math.max(0,3-gap)*2;
  return score+focus-pressure+(a.ap+a.mp)*.035;
 }
 const randomEffects=new Set(['dice','bet','omen','fate']);
 const isRoll=(state,n)=>randomEffects.has(roles[active(state).role].skills[n]?.[6]);
 // Évaluer les deux tirages sans consommer la graine du vrai combat.
 // Anticiper au plus une suite par issue, puis rendre la main au jeu au tirage.
 function rollValue(state,action,steps,id,d,level,follow){
  const chance=active(state).lucky?.7:.5;
  function outcome(high){
   const next=copy(state);
   if(!play(next,...action,()=>high?1:0))return -Infinity;
   let score=value(next,id,d,level);
   if(follow&&next.winner===null&&next.units[id].hp){
    for(const move of choices(next,steps,level)){
     if(isRoll(next,move[0])){
      score=Math.max(score,rollValue(next,move,steps,id,d,level,false));
     }else{
      const after=copy(next);
      if(play(after,move[0],move[1],null))score=Math.max(score,value(after,id,d,level));
     }
    }
   }
   return score;
  }
  return (1-chance)*outcome(false)+chance*outcome(true);
 }
 // Beam search over one activation. Every branch uses the game's own rules.
 function plan(s,level){
  if(!level||s.winner!==null)return [];
  const id=s.i,d=distances(s,active(s)),width=[0,3,7,18][level];
  const root={state:s,steps:[],score:value(s,id,d,level)};
  let best=root,front=[root];
  const seen=new Set();
  for(let depth=0;depth<[0,2,3,5][level]&&front.length;depth++){
   const pending=[];
   for(const {state,steps} of front){
    for(const action of choices(state,steps,level)){
     if(isRoll(state,action[0])){
      const path=[...steps,action];
      const score=rollValue(state,action,path,id,d,level,level>=2&&depth+1<[0,2,3,5][level]);
      if(score>best.score+.001)best={steps:path,score,roll:true};
      continue;
     }
     const next=copy(state);
     if(!play(next,action[0],action[1],null)||!next.units[id].hp)continue;
     const key=next.units.map(u=>[u.p,u.hp,u.kind,u.owner,u.shield,u.relayAP,u.used,+!!u.walked,u.waits?.join('-'),u.charges,u.boost,u.pass,+!!u.linked,u.poison,+!!u.resistFlow,u.marker,+!!u.mark,+!!u.drained].join('.')).join('/')+':'+
      [next.units[id].ap,next.units[id].mp,next.units[id].anchor,...next.traps.map(t=>t.p)].join(',');
     if(seen.has(key))continue;
     seen.add(key);
     const node={state:next,steps:[...steps,action],score:value(next,id,d,level)};
     if(node.score>best.score+.001||(best.roll&&Math.abs(node.score-best.score)<.001))best=node;
     if(next.winner===null&&(active(next).ap||active(next).mp))pending.push(node);
    }
   }
   front=pending.sort((a,b)=>b.score-a.score).slice(0,width);
  }
  return best.steps;
 }
 return {levels,plan};
})();
