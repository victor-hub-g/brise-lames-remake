"use strict";
const Combat=(()=>{
 // Réglages d'essai : relief=false redonne la V27 à plat, mp règle les PM de base.
 const options=Object.assign({relief:true,mp:3,bonus:'A',step:false,agile:true,hisser:true,familiers:true},globalThis.reglages);
 // Règles des hauteurs : montée, dégâts et portée d'en haut, dégâts de chute par niveau.
 const highland={climb:1,power:options.bonus==='B'?0:2,range:['B','C'].includes(options.bonus)?1:0,fall:6};
 // Règles gardées : agile = Assassin, Bastion et Berserker montent pour 1 PM. hisser = le Grappin tire d'un niveau vers le haut par case.
 const climb=u=>options.agile&&[4,7,13].includes(u.role)?0:highland.climb;
 const roles=[
  {name:'Archer',hp:82,skills:[['Tir précis',3,1,6,16],['Bourrasque',4,1,4,10,2],['Marque',2,1,6,0,0,'mark']]},
  {name:'Chevalier',hp:94,skills:[['Estoc',3,1,2,17],['Heurtoir',2,1,1,9,2],['Bond',3,1,3,0,0,'jump']]},
  {name:'Druide',hp:84,skills:[['Épine',3,1,4,14],['Floraison',3,0,3,-15],['Écorce',2,0,4,0,0,'shield']]},
  {name:'Mage',hp:77,skills:[['Braise',3,1,6,14],['Nova',4,1,5,16,0,'area'],['Éclipse',2,1,2,0,0,'jump']]},
  {name:'Assassin',hp:77,skills:[['Entaille',3,1,1,21],['Sangsue',3,1,3,16,0,'drain'],['Guet-apens',2,1,4,0,0,'trap']]},
  {name:'Invocateur',hp:89,skills:[['Trait astral',3,1,5,17],['Feu follet',2,1,3,0,0,'summon'],['Relais',2,1,5,0,0,'relay']]},
  {name:'Feu follet',hp:18,skills:[]},
  {name:'Bastion',hp:104,skills:[['Coup de poing',3,1,1,16],['Égide',3,0,3,0,0,'ward'],['Riposte',3,1,2,9,0,'bash']]},
  {name:'Horloger',hp:85,skills:[['Tic-tac',3,1,4,17],['Décalage',2,1,3,0,0,'blink'],['Minuit',2,1,2,7,0,'burst']]},
  {name:'Flambeur',hp:78,skills:[['Pile ou face',3,1,4,12,0,'dice'],['Pari',1,0,4,0,0,'bet'],['Carte sûre',3,1,3,13]]},
  {name:'Corsaire',hp:83,skills:[['Coup de crochet',3,1,1,19],['Grappin',2,2,5,6,-2],['Déferlante',4,1,3,14,2]]},
  {name:'Alchimiste',hp:87,skills:[['Acide',3,1,4,16],['Venin',3,1,4,6,0,'venom'],['Antidote',2,0,4,-8,0,'clean']]},
  {name:'Barde',hp:85,skills:[['Accord',3,1,4,16],['Refrain',2,0,4,0,0,'boost'],['Tempo',2,0,3,0,0,'speed']]},
  {name:'Berserker',hp:87,skills:[['Hache',3,1,1,18],['Furie',3,1,2,12,0,'rage'],['Ruée',2,1,2,0,0,'jump']]},
  {name:'Artilleur',hp:80,skills:[['Salve',3,2,6,16],['Brèche',3,1,4,10,0,'break'],['Mortier',4,3,5,14,0,'area']]},
  {name:'Oracle',hp:84,skills:[['Rayon',3,1,4,15],['Présage',3,0,3,-14,0,'omen'],['Augure',2,0,3,0,0,'fate']]}
 
 ];
 // Réserve fixe des héros, avant les bonus d’équipement.
 for(const [id,role] of roles.entries())if(id!==6)role.hp+=44;
 // Three optional techniques per class. The last one skips two turns after use.
 const extra=[
 ['Tir posé · +3 dégâts directs à 4 PO ou plus avant de marcher.', ['Harpon',3,2,5,10,-2],['Repli',2,1,3,0,0,'jump'],['Pluie de traits',4,3,6,17,0,'area']],
 ['Escorte · −2 dégâts directs aux alliés adjacents, sans cumul.', ['Parade',2,0,1,0,0,'shield'],['Défi',2,2,4,5,-2],['Grand arc',4,1,1,21,0,'area']],
 ['Sève · +3 soins sur une cible sous la moitié de ses PV.', ['Ronces',3,1,4,5,0,'venom'],['Rosée',2,0,2,-7,0,'clean'],['Renaissance',4,0,4,-24]],
 ['Incendie · +3 dégâts de zone si deux adversaires sont touchés.', ['Onde',3,1,3,11,2],['Étincelle',2,1,3,8],['Météore',5,2,5,24,0,'area']],
 ['Embuscade · +10 % en mêlée contre une cible isolée. Esquive le tacle.', ['Fumée',2,1,2,0,0,'jump'],['Lame noire',3,1,2,7,0,'venom'],['Exécution',4,1,1,28,0,'break']],
 ['Lien · à la perte d’une invocation, +1 PA au prochain tour, sans cumul.', ['Voile',2,0,4,0,0,'shield'],['Étoile',3,1,4,10,0,'area'],['Comète',4,1,5,19,2]],
 null,
 ['Rempart · −2 dégâts directs en mêlée sous bouclier.', ['Provocation',2,2,3,5,-2],['Pilier',3,1,2,12,2],['Séisme',4,1,2,18,0,'area']],
 ['Pendule · chaque Décalage charge Minuit (+14, deux charges max).',['Retour',2,2,4,6,-2],['Sursis',2,0,3,0,0,'shield'],['Fracture',4,1,4,21,0,'break']],
 ['Veine · après un revers, 70 % de réussite au prochain tirage.', ['Bluff',2,1,3,7,0,'dice'],['Évasion',2,1,3,0,0,'jump'],['Jackpot',4,1,4,18,0,'dice']],
 ['Pied marin · +3 dégâts directs depuis un courant.', ['Abordage',3,1,4,0,0,'jump'],['Crochet volant',3,2,4,13],['Maelström',4,1,3,18,0,'area']],
 ['Catalyse · +3 dégâts directs contre une cible empoisonnée.', ['Vapeur',3,1,3,10,0,'area'],['Élixir',3,0,3,-13],['Vitriol',4,1,4,20,0,'break']],
 ['Harmonie · Refrain donne +10 au lieu de +8 à un autre héros.', ['Berceuse',3,0,3,-12],['Dissonance',3,1,3,10,2],['Final',4,1,4,17,0,'area']],
 ['Rage · +2 dégâts directs sous la moitié de ses PV.', ['Crochet',2,2,3,6,-2],['Rugissement',2,0,0,0,0,'boost'],['Fendoir',4,1,1,25,0,'break']],
 ['Calibrage · +2 dégâts directs à 6 PO ou plus.', ['Recul',3,1,2,10,2],['Viseur',2,1,5,0,0,'mark'],['Bombarde',5,3,6,22,0,'area']],
 ['Clairvoyance · +2 soins si la cible porte un bouclier.', ['Bénédiction',2,0,3,0,0,'shield'],['Signe',2,1,4,0,0,'mark'],['Prodige',4,0,4,-20,0,'omen']]
 ];
 extra.forEach((v,i)=>{if(v){roles[i].passive=v[0];roles[i].skills.push(...v.slice(1))}});
 const beasts={
  1:{name:'Feu follet',hp:18,mp:3,range:4,damage:7,cd:1,attack:'Flammèche'},
  6:{name:'Loup',hp:28,mp:4,range:1,damage:11,cd:2,attack:'Morsure'},
  7:{name:'Golem',hp:45,mp:2,range:1,damage:7,cd:3,lourd:true,attack:'Poing de pierre'}
 };
 roles[5].skills.push(['Loup',4,1,3,0,0,'summon'],['Golem',5,1,4,0,0,'summon']);
 const orders=['Attaquer','Protéger','Suivre'];
 const summons=(s,id)=>s.units.filter(t=>t.role===6&&t.owner===id&&t.hp);
 const hasSummon=k=>[1,6,7].some(i=>spells(k)[i]);
 const species=u=>beasts[u.kind||1];
 // Le Loup et le Feu follet se déplacent comme un héros ; le Golem est trop lourd. familiers=false redonne la V32.
 const mobile=u=>u.role!==6||options.familiers&&!species(u).lourd;
 const unitName=u=>u.role===6?species(u).name:roles[u.role].name;
 function command(s,id,order){
  const pet=s.units[id];
  if(s.winner!==null||!pet?.hp||pet.role!==6||pet.owner!==s.i||!Number.isInteger(order)||!orders[order])return false;
  pet.order=order;return true;
 }
 const cooldown=(u,n)=>Math.max(0,(u.waits?.[n]||0));
 const tackle=(s,u)=>u.role!==4&&s.units.some(t=>t.hp&&t.team!==u.team&&([1,7,13].includes(t.role)||t.kind===7)&&dist(u.p,t.p)===1)?1:0;
 const limit=6000,fees=[750,900,750,850,750,800,0,850,850,700,800,750,750,850,800,750];
 const gear=[
  {name:'Sans équipement',cost:0},
  {name:'Bottes du vent',cost:400,bonus:'+1 PM',mp:1},
  {name:'Cotte de chêne',cost:400,bonus:'+14 PV',hp:14},
  {name:'Lunette astrale',cost:400,bonus:'+1 PO à distance',range:1},
  {name:'Sablier doré',cost:750,bonus:'+1 PA',ap:1},
  {name:'Gants de duel',cost:250,bonus:'+2 dégâts directs',power:2},
  {name:'Heaume de garde',cost:200,bonus:'+7 PV',hp:7},
  {name:'Diadème sylvestre',cost:300,bonus:'+4 aux soins',heal:4},
  {name:'Lame solaire',cost:500,bonus:'+3 dégâts directs',power:3},
  {name:'Plastron de fer',cost:650,bonus:'+18 PV',hp:18},
  {name:'Grèves de cuir',cost:150,bonus:'+5 PV',hp:5},
  {name:'Anneau de braise',cost:300,bonus:'+1 dégât direct',power:1},
  {name:'Pendentif de jade',cost:350,bonus:'+12 PV',hp:12},
  {name:'Anneau du ressac',cost:400,bonus:'+1 case de poussée'},
  {name:'Bottes d’écume',cost:400,bonus:'Refuser le courant gratuitement'},
  {name:'Amulette du guetteur',cost:400,bonus:'+4 sur une marque alliée'}
 ];
 const slots=['Casque','Arme','Armure','Bottes','Anneau','Amulette'];
 const allowed=[[0,6,7],[0,5,8],[0,2,9],[0,1,10,14],[0,4,11,13],[0,3,12,15]];
 const blank=()=>({items:slots.map(()=>0),rune:0,spells:[true,false,false]});
 const items=k=>k.items||allowed.map(list=>list.includes(k.item)?k.item:0);
 const spells=k=>k.spells||[true,true,true];
 const elements=['Neutre','Feu','Eau','Air','Terre'];
 const affinities=[[3,3],[4,4],[4,2],[1,1],[3,2],[1,0,0],[],[4,0,4],[3,0,1],[1,0,3],[4,2,2],[4,1,2],[3,0,0],[4,1,0],[1,4,1],[3,2,0]];
 const empty=()=>Array.from({length:6},()=>({item:0,rune:0}));
 function price(role,k){
  return fees[role]+items(k).reduce((sum,i)=>sum+gear[i].cost,0)+(k.rune?300:0)+250*spells(k).slice(1).filter(Boolean).length;
 }
 function budget(lineup,kits,team,sides=lineup.map((_,i)=>i%2)){
  const ids=lineup.map((_,i)=>i).filter(i=>sides[i]===team);
  const spent=ids.reduce((sum,id)=>sum+price(lineup[id],kits[id]),0);
  return {spent,valid:ids.length===3&&spent<=limit};
 }
 function validKit(k){
  if(!k||!Number.isInteger(k.rune)||!elements[k.rune])return false;
  if(!k.items&&(!Number.isInteger(k.item)||!gear[k.item]))return false;
  const list=items(k),known=spells(k);
  return Array.isArray(list)&&list.length===6&&allowed.every((ids,i)=>ids.includes(list[i]))&&
    Array.isArray(known)&&[3,6,8].includes(known.length)&&known[0]===true&&Array.from(known).every(v=>typeof v==='boolean');
 }
 function stats(role,k){
  const list=items(k),sum=key=>list.reduce((v,i)=>v+(gear[i][key]||0),0);
  return {items:list.slice(),rune:k.rune,spells:spells(k).slice(),extra:sum('hp'),range:sum('range'),power:sum('power'),
   heal:sum('heal'),maxHp:roles[role].hp+sum('hp'),maxAp:6+sum('ap'),maxMp:options.mp+sum('mp')};
 }
 const maxHp=u=>u.role===6?species(u).hp:roles[u.role].hp+(u.extra||0);
 // Spell numbers include the wearer's bonuses, before target resistance.
 function skill(u,n){
  const row=roles[u.role].skills[n].slice(),el=affinities[u.role][n]||(n>=3&&row[4]?affinities[u.role][0]:0);
  const g=u;
  if(row[3]>1&&!['jump','blink'].includes(row[6]))row[3]+=g.range||0;
  if(row[4]>0)row[4]+=(g.power||0)+(el&&u.rune===el?3:0);
  if(row[4]<0)row[4]-=(g.heal||0)+(el&&u.rune===el?3:0);
  if(row[6]==='burst')row[4]+=14*(u.charges||0);
  if(row[6]==='bash')row[4]+=Math.min(10,Math.floor((u.shield||0)/2));
  if(row[6]==='rage')row[4]+=Math.min(14,Math.floor((maxHp(u)-(u.hp??maxHp(u)))/4));
  if(row[4]>0)row[4]=Math.max(1,row[4]+(u.boost||0)+(u.pass||0));
  row[7]=el;
  row[8]=u.role===4&&row[6]==='drain'?50:0;
  row[9]=row[6]==='summon'?beasts[n].cd:n>=3?(n===5?2:1):0;
  row[10]=u.lucky?70:50;
  if(row[6]==='summon')row[11]=beasts[n];
  return row;
 }
 const walls=[12,19,21,23,25,55,57,59,61,68],x=p=>p%9,y=p=>Math.floor(p/9);
 // Essai du Gué. Les leçons et replays à plat de la V27 utilisent leurs cases d'origine.
 const exemple=new URLSearchParams(globalThis.location?.search||'').get('demo');
 const ancienPlateau=['0','1','2','oracle','tir','passe','soin','releve','combo'].includes(exemple);
 if(options.relief&&!ancienPlateau)walls.push(33,47);
 const maps=[
  {name:'Le gué des runes',walls,channels:[3,5],relief:[
   '011010110',
   '012110121',
   '011010110',
   '010010010',
   '001020100',
   '010010010',
   '011010110',
   '121011210',
   '011010110']},
  {name:'Les îles de givre',walls:[10,16,19,22,25,30,50,55,58,61,64,70],channels:[2,6],relief:[
   '010111011',
   '110121011',
   '110121010',
   '010111010',
   '010121010',
   '010111010',
   '010121011',
   '110121011',
   '110111010']},
  {name:'La faille ardente',walls:[13,20,21,23,24,37,43,56,57,59,60,67],channels:[1,7],relief:[
   '001111100',
   '001222101',
   '001212101',
   '001121100',
   '001222100',
   '001121100',
   '101212100',
   '101222100',
   '001111100']}
 ];
 // Une ligne de chiffres par rangée, de haut en bas. Symétrique par rotation, comme les départs.
 for(const m of maps)m.levels=[...m.relief.join('')].map(Number);
 const height=(s,p)=>s.flat||p<0?0:maps[s.map].levels[p];
 const above=(s,a,b)=>height(s,a)>height(s,b);
 const cell=(a,b)=>a>=0&&a<9&&b>=0&&b<9?a+9*b:-1;
 const dist=(a,b)=>Math.abs(x(a)-x(b))+Math.abs(y(a)-y(b));
 const at=(s,p)=>s.units.find(u=>u.hp&&u.p===p);
 const free=(s,p)=>p>=0&&p<81&&!maps[s.map].walls.includes(p)&&!at(s,p);
 const active=s=>s.units[s.i];
 // Tirage par manche, indépendant des dés de combat.
 function tideAt(s,round=s.round){
  const h=Math.imul(s.tideSeed^Math.imul(round,0x9e3779b9),0x85ebca6b);
  return ((h^(h>>>16))>>>0)%3-1;
 }
 const flow=(s,p)=>maps[s.map].channels.includes(x(p))?tideAt(s)*(x(p)<4?1:-1):0;
 // premier : équipe qui joue en premier. cases : positions choisies pendant le placement, dans l'ordre de chaque équipe.
 function duel(map,parties,seed=3,premier=0,cases=null){
  const ids=[],kits=[],sides=[];
  for(let i=0;i<Math.max(...parties.map(p=>p.length));i++)for(const t of [premier,1-premier]){
   const h=parties[t][i];if(h){ids.push(h.role);kits.push(h.kit);sides.push(t)}
  }
  const game=start(map,ids,kits,sides);
  if(cases){
   const rang=[0,0];for(const u of game.units)u.p=cases[u.team][rang[u.team]++];
   if(new Set(game.units.map(u=>u.p)).size!==game.count||game.units.some(u=>!Number.isInteger(u.p)||u.p<0||u.p>80||maps[map].walls.includes(u.p)))throw Error('Placement invalide');
  }
  game.tideSeed=seed;game.units[0].ap--;
  return game;
 }
 function start(map=0,lineup=[0,0,1,1,2,2],kits=empty(),sides=lineup.map((_,i)=>i%2)){
  if(!maps[map]||lineup.length!==kits.length||sides.length!==lineup.length||!sides.every(t=>t===0||t===1)||
    !lineup.every(i=>Number.isInteger(i)&&fees[i])||!kits.every((k,i)=>validKit(k)&&spells(k).length<=roles[lineup[i]].skills.length)||
    ![0,1].every(t=>budget(lineup,kits,t,sides).valid))throw Error('Équipe invalide ou budget dépassé');
  const spawns=[27,38,63,45,72,54],used=[0,0];
  return {map,flat:!options.relief,tideSeed:3,count:lineup.length,traps:[],events:[],round:1,i:0,winner:null,units:lineup.map((_,id)=>{
   const team=sides[id],tile=spawns[used[team]++],p=team?80-tile:tile;
   const role=lineup[id],base=stats(role,kits[id]);
   return {id,p,role,team,...base,hp:base.maxHp,ap:base.maxAp,mp:base.maxMp,anchor:false,charges:0,boost:0,poison:0,used:0,drained:false,mark:false,shield:0};
  })};
 }
 function paths(s,u=active(s)){
  // Parcours par coût croissant : monter d'un niveau coûte 1 PM de plus, jamais deux niveaux d'un coup.
  const tax=tackle(s,u),first=Object.assign([],{cost:0}),routes=new Map([[u.p,first]]),waves=[[u.p]];
  for(let c=0;c<waves.length;c++)for(const p of waves[c]||[]){
   const r=routes.get(p);
   if(r.cost!==c||r.length&&mine(s,u,p))continue;
   for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]]){
    const t=cell(x(p)+a,y(p)+b);
    if(!free(s,t))continue;
    const up=height(s,t)-height(s,p),cost=c+1+(up>0?climb(u):0);
    if(up>1||cost+tax>u.mp||(routes.get(t)?.cost??99)<=cost)continue;
    routes.set(t,Object.assign([...r,t],{cost}));(waves[cost]??=[]).push(t);
   }
  }
  routes.delete(u.p);return routes;
 }
 // Traversal between cell centres. Two closed corners stop a diagonal shot.
 function visible(s,a,b){
  const dx=x(b)-x(a),dy=y(b)-y(a),sx=Math.sign(dx),sy=Math.sign(dy);
  let i=0,j=0;
  while(i<Math.abs(dx)||j<Math.abs(dy)){
   let k=(1+2*i)*Math.abs(dy)-(1+2*j)*Math.abs(dx);
   if(!k&&!free(s,cell(x(a)+(i+1)*sx,y(a)+j*sy))&&!free(s,cell(x(a)+i*sx,y(a)+(j+1)*sy)))return false;
   if(k<=0)i++;if(k>=0)j++;
   const p=cell(x(a)+i*sx,y(a)+j*sy);
   if(p!==b&&!free(s,p))return false;
  }
  return true;
 }
 const mine=(s,u,p)=>s.traps.find(t=>t.p===p&&t.team!==u.team);
 const sheltered=(s,p)=>maps[s.map].walls.some(w=>dist(w,p)===1);
 // Seuls les coups directs peuvent bénéficier de l’abri. La protection ne se cumule pas.
 function strike(v,dmg,el=0,cover=false){
  if(dmg>0&&el&&v.rune===el)dmg=Math.max(1,dmg-3);
  const reduction=cover&&dmg>0?Math.min(3,dmg-1):0;
  const damage=dmg>0?dmg-reduction+(v.mark?8:0):dmg;
  const absorbed=damage>0?Math.min(damage,v.shield):0;
  return {v,absorbed,cover:reduction,attack:dmg>0,delta:Math.max(-v.hp,Math.min(absorbed-damage,maxHp(v)-v.hp))};
 }
 // Le choc utilise le bouclier restant, sans rune, marque ni bonus du lanceur.
 function impact(v,shock,prior,force=8){
  const absorbed=Math.min(force,v.shield-(prior?.absorbed||0));
  return {v,shock,absorbed,delta:-Math.min(v.hp+(prior?.delta||0),force-absorbed)};
 }
 function apply(s,h){
  if(h.v.hp<=0)return;
  h.v.hp+=h.delta;
  if(h.attack){h.v.mark=false;h.v.marker=null}
  if(h.absorbed)h.v.shield-=h.absorbed;
  if(!h.v.hp&&h.v.role===5)for(const pet of summons(s,h.v.id))pet.hp=0;
  if(!h.v.hp&&h.v.role===6&&h.v.owner!=null)s.units[h.v.owner].refund=1;
  s.events.push({p:h.v.p,delta:h.delta,id:h.v.id,cover:h.cover,shock:h.shock,fall:h.fall,absorbed:h.absorbed});
 }
 function trigger(s,u){
  const t=mine(s,u,u.p);
  if(!t||!u.hp)return;
  s.traps.splice(s.traps.indexOf(t),1);
  apply(s,strike(u,18));
  s.events.at(-1).trap=true;s.events.at(-1).source=t.owner;
 }
 // Portée réelle vers une case : un sort offensif à distance gagne 1 case d'en haut.
 function reach(s,u,n,p){
  const row=skill(u,n);
  return row[3]+(row[3]>1&&row[4]>0&&above(s,u.p,p)?highland.range:0);
 }
 const once=['burst','bet','speed','fate','boost','clean','ward','venom'];
 const synergies={cross:3,pass:4,mend:5};
 function partner(s,u,p,available=false){
  return s.units.find(v=>v.hp&&v.team===u.team&&v.id!==u.id&&v.role!==6&&dist(v.p,p)===1&&(!available||!v.pass));
 }
 function preview(s,n,p,roll=null){
  const u=active(s),v=at(s,p),[name,cost,min,max,dmg,push,effect,el,rate]=skill(u,n),d=dist(u.p,p);
  if(cooldown(u,n))return null;
  if((u.used||0)&(1<<n))return null;
  if(effect==='drain'&&u.drained)return null;
  if(!u.spells[n]||u.ap<cost||d<min||d>max+(max>1&&dmg>0&&above(s,u.p,p)?highland.range:0))return null;
  if(effect==='jump'||effect==='blink')return free(s,p)?{v:u,dest:p,cost,name,delta:0,effect}:null;
  if(!visible(s,u.p,p))return null;
  if(effect==='relay'){
   if(!v||v.role!==6||v.owner!==u.id)return null;
   return {v,dest:u.p,cost,name,effect,delta:0,origin:p};
  }
  function direct(target,damage,multi=false){
   const gap=dist(u.p,target.p);
   let combo=null;
   if(!u.linked&&target.role!==6&&effect!=='area'){
    if(synergies.cross&&damage>0&&!push&&gap>=3){
     const ally=partner(s,u,target.p);
     if(ally){damage+=synergies.cross;combo={type:'cross',ally:ally.id,amount:synergies.cross}}
    }
    if(synergies.mend&&damage<0&&u!==target&&target.shield){
     const extra=Math.min(synergies.mend,maxHp(target)-target.hp+damage-(u.role===2&&target.hp*2<maxHp(target)?3:0)-(u.role===15?2:0));
     if(extra>0){damage-=extra;combo={type:'mend',ally:target.id,amount:extra}}
    }
   }
   if(damage<0){
    if(u.role===2&&target.hp*2<maxHp(target))damage-=3;
    if(u.role===15&&target.shield)damage-=2;
   }else{
    if(u.role===0&&!u.walked&&gap>=4)damage+=3;
    if(u.role===3&&multi)damage+=3;
    if(u.role===4&&gap===1&&!s.units.some(o=>o!==target&&o.hp&&o.team===target.team&&dist(o.p,target.p)===1))damage=Math.round(damage*1.1);
    if(u.role===10&&flow(s,u.p))damage+=3;
    if(u.role===11&&target.poison)damage+=3;
    if(u.role===13&&u.hp*2<maxHp(u))damage+=2;
    if(u.role===14&&gap>=6)damage+=2;
    if(target.role===7&&target.shield&&gap===1&&effect!=='break')damage-=2;
    if(s.units.some(o=>o.hp&&o.role===1&&o.team===target.team&&dist(o.p,target.p)===1))damage-=2;
    if(target.mark&&target.marker!==u.id&&s.units[target.marker]?.team===u.team&&u.items.includes(15))damage+=4;
    if(above(s,u.p,target.p))damage+=highland.power;
    damage=Math.max(1,damage);
   }
   const result=strike(effect==='break'?{...target,shield:0}:target,damage,el,gap>=2&&sheltered(s,target.p));
   result.v=target;result.combo=combo;result.high=damage>0&&above(s,u.p,target.p);return result;
  }
  if(effect==='area'){
   if(maps[s.map].walls.includes(p))return null;
   const zone=Array.from({length:81},(_,i)=>i).filter(i=>dist(i,p)<=1&&!maps[s.map].walls.includes(i));
   const victims=s.units.filter(t=>t.hp&&t.team!==u.team&&zone.includes(t.p));
   const impacts=victims.map(t=>direct(t,dmg,victims.length>1));
   // La disparition du familier ne rapporte ni dégâts volés ni remboursement.
   const fallen=impacts.filter(h=>h.v.role===5&&h.v.hp+h.delta<=0).map(h=>h.v.id);
   const hits=impacts.filter(h=>h.v.role!==6||!fallen.includes(h.v.owner));
   const heal=Math.min(maxHp(u)-u.hp,Math.floor(hits.reduce((sum,h)=>sum-h.delta,0)*rate/100));
   return {zone,hits,heal,v:hits[0]?.v,dest:p,cost,name,effect};
  }
  if(effect==='trap'||effect==='summon'){
   if(!free(s,p)||s.traps.some(t=>t.p===p))return null;
   if(effect==='trap'?s.traps.filter(t=>t.team===u.team).length>=2:summons(s,u.id).length>=2)return null;
   return {v:u,dest:p,cost,name,effect,delta:0,pet:effect==='summon'?beasts[n]:null};
  }
  if(['ward','bet','boost','speed','fate'].includes(effect)){
   const valid=v&&v.team===u.team&&v.role!==6&&(effect==='ward'?v.shield<15:effect==='speed'?v===u:effect==='fate'?!v.shield&&!v.boost:!v.boost);
   return valid?{v,dest:p,cost,name,delta:0,effect}:{range:true};
  }
  if(effect==='mark'||effect==='shield'){
   const valid=v&&(effect==='mark'?v.team!==u.team&&!v.mark:v.team===u.team&&!v.shield);
   return valid?{v,dest:p,cost,name,delta:0,effect}:{range:true};
  }
  if(!v||(u.team===v.team)!==(dmg<0)||(dmg<0&&v.hp===maxHp(v)&&!(effect==='clean'&&(v.poison||v.mark||v.boost<0))))return {range:true};
  if(effect==='venom'&&v.poison)return {range:true};
  const power=effect==='dice'?Math.round(dmg*(roll===null?(u.lucky?1.55:1.25):roll?2:.5)):
   effect==='omen'?dmg+(roll===null?0:roll?-8:8):dmg;
  const h=direct(v,power);
  h.v=v;
  if(effect==='dice'||effect==='omen'){
   h.variants=[false,true].map(high=>direct(v,effect==='dice'?Math.round(dmg*(high?2:.5)):dmg+(high?-8:8)));
   h.outcomes=h.variants.map(out=>out.delta);
  }
  const heal=h.attack?Math.min(maxHp(u)-u.hp,Math.floor(-h.delta*rate/100)):0;
  let dest=p;
  if(push&&v.hp+h.delta>0&&mobile(v)&&!v.anchor){
   const dx=x(p)-x(u.p),dy=y(p)-y(u.p),horizontal=Math.abs(dx)>=Math.abs(dy);
   const steps=Math.abs(push)+(push>0&&u.items.includes(13)?1:0);
   for(let i=0;i<steps;i++){
    const t=cell(x(dest)+(horizontal?Math.sign(dx*push):0),y(dest)+(horizontal?0:Math.sign(dy*push)));
    if(!free(s,t)){
     if(push>0&&maps[s.map].walls.includes(t)){
      const hit=impact(v,'push',h);
      h.shock=hit.shock;h.shockDelta=hit.delta;h.shockAbsorbed=hit.absorbed;
      h.delta+=hit.delta;h.absorbed+=hit.absorbed;
     }
     break;
    }
    if(push<0&&dist(t,u.p)>=dist(dest,u.p))break;
    // Une marche arrête le déplacement. Le choc expérimental concerne les poussées seules.
    const drop=height(s,dest)-height(s,t);
    if(drop===-1&&options.hisser&&u.role===10&&n===1)h.lift=true;
    else if(drop<0){
     if(options.step&&push>0){
      const hit=impact(v,'step',h,4);
      h.shock=hit.shock;h.shockDelta=hit.delta;h.shockAbsorbed=hit.absorbed;
      h.delta+=hit.delta;h.absorbed+=hit.absorbed;
     }
     break;
    }
    dest=t;
    if(drop>0){
     const hit=impact(v,'fall',h,highland.fall*drop);
     h.fall=(h.fall||0)+hit.delta;h.delta+=hit.delta;h.absorbed+=hit.absorbed;
     if(v.hp+h.delta<=0)break;
    }
    if(mine(s,v,t)){
     const trap=strike({...v,hp:v.hp+h.delta,mark:false,shield:v.shield-h.absorbed},18);
     h.trapDelta=trap.delta;h.trapAbsorbed=trap.absorbed;
     break;
    }
   }
  }
  if(synergies.pass&&!u.linked&&push&&dest!==p&&v.role!==6&&v.hp+h.delta+(h.trapDelta||0)>0){
   const ally=partner(s,u,dest,true);
   if(ally)h.combo={type:'pass',ally:ally.id,amount:synergies.pass};
  }
  return {...h,dest,cost,name,heal,effect};
 }
 function driftInfo(s,u){
  const step=flow(s,u.p);
  if(!step||!u.hp||u.resistFlow||u.anchor||u.role===6)return {dest:u.p};
  const t=cell(x(u.p),y(u.p)+step);
  if(maps[s.map].walls.includes(t))return {dest:u.p,hit:impact(u,'tide')};
  return {dest:free(s,t)?t:u.p};
 }
 const drift=(s,u)=>driftInfo(s,u).dest;
 // Distance réelle jusqu'à une cible, en contournant les murs et les unités.
 function approach(s,pet,goals){
  return field(s,goals.map(t=>t.p),t=>t===pet.p||free(s,t),100);
 }
 // Coût de marche jusqu'au but le plus proche, relief compris. Frapper depuis le bas reste possible.
 function field(s,goals,open,far,effort=highland.climb){
  const distance=Array(81).fill(far),q=goals.slice();
  for(const p of q)distance[p]=0;
  for(const p of q)for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){
   const t=cell(x(p)+dx,y(p)+dy);
   if(t<0||!open(t))continue;
   const up=goals.includes(p)?0:height(s,p)-height(s,t),cost=distance[p]+1+(up>0?effort:0);
   if(up<=1&&cost<distance[t]){distance[t]=cost;q.push(t)}
  }
  return distance;
 }
 function petTurn(s,master,pet){
  const type=species(pet),order=pet.order;
  pet.mp=type.mp;
  const enemies=s.units.filter(t=>t.hp&&t.team!==master.team);
  const heroes=enemies.filter(t=>t.role!==6);
  if(!heroes.length)return;
  const threats=enemies.filter(t=>dist(t.p,master.p)<=3);
  const targets=order===1?threats:enemies;
  const pursue=order===0||order===1&&threats.length;
  const distance=approach(s,pet,pursue?(order===1?threats:heroes):[master]);
  const routes=paths(s,pet);routes.set(pet.p,[]);
  let best=-Infinity,route=[],victim=null;
  for(const [p,path] of routes){
   const home=dist(p,master.p);
   const view=p===pet.p?s:{...s,units:s.units.map(u=>u===pet?{...u,p}:u)};
   const trap=mine(s,pet,p);
   let score=-distance[p]*6-(path.cost||0)*.4-(trap?24:0);
   if(order===1)score-=Math.max(0,home-2)*32;
   if(order===2)score-=home*32;
   if(!pursue)score-=Math.min(...heroes.map(t=>dist(t.p,p)))*.5;
   let target=null,priority=0;
   for(const t of targets){
    const gap=dist(t.p,p);
    const high=above(s,p,t.p);
    if(gap>type.range+(high&&type.range>1?highland.range:0)||!visible(view,p,t.p))continue;
    const hit=strike(t,type.damage+(high?highland.power:0),0,gap>=2&&sheltered(s,t.p));
    const value=40+(t.role===6?0:12)+(t.hp+hit.delta===0?15:0)+(order===1?4*(4-dist(t.p,master.p)):0)-t.hp*.03;
    if(value>priority){priority=value;target=t}
   }
   if(target){
    score+=priority;
    if(type.range>1&&order===0)score+=dist(target.p,p)*7;
   }
   if(score>best){best=score;route=path;victim=target}
  }
  const action={id:pet.id,path:route,origin:pet.p};
  s.petMoves.push(action);
  if(route.length){
   pet.mp-=route.cost+tackle(s,pet);pet.p=route.at(-1);trigger(s,pet);
  }
  if(!pet.hp||!victim)return;
  action.target=victim.p;
  apply(s,strike(victim,type.damage+(above(s,pet.p,victim.p)?highland.power:0),0,dist(pet.p,victim.p)>=2&&sheltered(s,victim.p)));
  Object.assign(s.events.at(-1),{from:pet.p,source:master.id,pet:pet.id});
 }
 function tide(s){
  // Toutes les destinations sont décidées avant de libérer les cases des victimes.
  const moves=[],impacts=[];
  for(const u of s.units){
   const {dest:t,hit}=driftInfo(s,u);
   if(hit)impacts.push(hit);
   if(t!==u.p)moves.push({u,t});
   u.anchor=false;u.resistFlow=false;
  }
  for(const m of moves)if(moves.filter(a=>a.t===m.t).length===1)m.u.p=m.t;
  for(const hit of impacts)apply(s,hit);
  for(const {u} of moves)trigger(s,u);
  for(const u of s.units)if(u.hp&&u.poison){
   apply(s,strike(u,6));s.events.at(-1).venom=true;s.events.at(-1).source=u.poisoner;u.poison--;
  }
  s.round++;
 }
 function finish(s){
  const alive=[0,1].map(team=>s.units.slice(0,s.count).some(u=>u.hp&&u.team===team));
  if(!alive[0]||!alive[1])s.winner=alive[0]?0:alive[1]?1:2;
 }
 // Une seule relève par bénéficiaire. À égalité de PV, priorité au premier dans l'ordre de jeu.
 function rescueTarget(s,a=active(s)){
  if(a.anchor||a.ap<1||!a.hp||a.role===6)return null;
  let ally=null;
  for(const u of s.units){
   if(u.team!==a.team||u.role===6||!u.hp||u.rescued||u.hp*2>maxHp(u)||dist(u.p,a.p)!==1)continue;
   if(!ally||u.hp<ally.hp)ally=u;
  }
  return ally;
 }
 function advance(s){
  do{
   if(++s.i===s.count){tide(s);s.i=0;finish(s);if(s.winner!==null)return}
  }while(!active(s).hp);
  active(s).drained=false;active(s).charges=0;active(s).used=0;
  const hero=active(s);
  hero.walked=false;hero.linked=false;
  if(hero.waits)hero.waits=hero.waits.map(v=>Math.max(0,v-1));
  hero.ap=hero.maxAp+(hero.refund||0)+(hero.relayAP||0);hero.refund=0;hero.relayAP=0;hero.mp=hero.maxMp;
 }
 function play(s,n,p,rng=Math.random){
  if(s.winner!==null)return false;
  const u=active(s);
  s.events=[];s.roll=null;s.petMoves=[];s.combo=null;
  if(n==='end'){
   if(u.role===5)for(const pet of summons(s,u.id)){
    petTurn(s,u,pet);finish(s);if(s.winner!==null)return true;
   }
   advance(s);
  }else if(n==='move'){
   const r=paths(s).get(p);if(!r)return false;
   u.mp-=r.cost+tackle(s,u);u.walked=true;u.p=p;trigger(s,u);
  }else if(n==='boots'){
   if(!u.items.includes(14)||u.anchor||!flow(s,u.p))return false;
   u.resistFlow=!u.resistFlow;
  }else if(n==='anchor'){
   if(u.anchor||u.ap<1)return false;
   const ally=rescueTarget(s,u);
   if(ally){
    ally.shield=Math.max(12,ally.shield);
    ally.rescued=true;ally.relayAP=1;
   }
   u.anchor=true;u.ap--;
  }else{
   if(!Number.isInteger(n)||n<0||n>=roles[u.role].skills.length||!Number.isInteger(p)||p<0||p>80)return false;
   let hit=preview(s,n,p);if(!hit?.v)return false;
   const e=hit.effect;
   const random=['dice','omen','bet','fate'].includes(e);
   const high=random&&rng?rng()>=(u.lucky ? .30 : .5):null;
   if(high!==null){
    hit=preview(s,n,p,high);
    s.roll={high,effect:e,delta:hit.delta};
   }
   if(n>=3||e==='summon'){u.waits=(u.waits||Array(roles[u.role].skills.length).fill(0)).slice();u.waits[n]=1+skill(u,n)[9]}
   if(u.role===9&&high!==null)u.lucky=!high;
   if(once.includes(e))u.used|=1<<n;
   if(hit.attack||e==='area'){u.boost=0;u.pass=0}
   if(hit.combo){
    u.linked=true;s.combo=hit.combo;
    if(hit.combo.type==='pass')s.units[hit.combo.ally].pass=hit.combo.amount;
   }
   u.ap-=hit.cost;
   if(hit.effect==='drain')u.drained=true;
   if(e==='ward')hit.v.shield=15;
   else if(e==='bet')hit.v.boost=high===null?3:high?10:-4;
   else if(e==='boost')hit.v.boost=u.role===12&&hit.v!==u?10:8;
   else if(e==='speed')u.mp+=2;
   else if(e==='fate'){if(high===false)hit.v.boost=-4;else hit.v.shield=high===null?8:18}
   else if(e==='blink'){u.charges=Math.min(2,u.charges+1);u.p=p;trigger(s,u)}
   else if(hit.effect==='relay'){
    hit.v.p=u.p;u.p=p;trigger(s,u);if(hit.v.hp)trigger(s,hit.v);
   }
   else if(hit.effect==='trap')s.traps.push({p,team:u.team,owner:u.id});
   else if(hit.effect==='summon')s.units.push({id:s.units.length,p,role:6,kind:n,order:0,owner:u.id,hp:beasts[n].hp,mp:beasts[n].mp,team:u.team,shield:0,mark:false});
   else if(hit.effect==='area'){hit.hits.forEach(h=>apply(s,h));if(hit.heal)apply(s,{v:u,delta:hit.heal})}
   else if(hit.effect==='mark'){hit.v.mark=true;hit.v.marker=u.id}
   else if(hit.effect==='shield')hit.v.shield=12;
   else{
    if(e==='burst')u.charges=0;
    if(e==='break')hit.v.shield=0;
    if(e==='venom'){hit.v.poison=2;hit.v.poisoner=u.id}
    if(e==='clean'){hit.v.poison=0;hit.v.mark=false;hit.v.marker=null;if(hit.v.boost<0)hit.v.boost=0}
    if(hit.effect!=='jump')apply(s,hit);
    if(hit.heal)apply(s,{v:u,delta:hit.heal});
    hit.v.p=hit.dest;
    trigger(s,hit.v);
   }
  }
  finish(s);
  if(s.winner===null&&!active(s).hp)advance(s);
  return true;
 }
 return {options,highland,climb,height,reach,field,rescueTarget,tideAt,beasts,orders,unitName,command,summons,species,mobile,hasSummon,cooldown,tackle,drift,driftInfo,sheltered,dist,duel,validKit,slots,allowed,blank,limit,fees,gear,elements,empty,price,budget,stats,maxHp,skill,start,roles,maps,walls,x,y,at,active,flow,paths,visible,preview,play};
})();
