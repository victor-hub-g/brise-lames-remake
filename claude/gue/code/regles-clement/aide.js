"use strict";
// Aides pendant le combat : pourquoi un bonus s'applique, pourquoi une cible est refusée, et un conseil au bon moment.
// Ce fichier lit le moteur sans le changer. aide-test.html vérifie que chaque détail retombe sur le vrai résultat.
const Aide=(()=>{
 const C=Combat,{dist,maxHp,flow,height}=C;
 const LIENS={cross:'Tir croisé',pass:'Passe décisive',mend:'Raccommodage'};
 const passifDe=u=>C.roles[u.role].passive.split(' · ')[0];
 const nom=u=>C.unitName(u);
 const voisin=(s,u,p,libre=false)=>s.units.find(v=>v.hp&&v.team===u.team&&v.id!==u.id&&v.role!==6&&dist(v.p,p)===1&&(!libre||!v.pass));

 // Détail d'un coup direct ou d'un soin sur une cible. valeur = effet sur le nombre de dégâts ou de PV rendus.
 function coup(s,n,cible,force=null,plusieurs=false){
  const u=C.active(s),row=C.skill(u,n),[,,,max,,push,effet,el]=row,oui=[],non=[],gap=dist(u.p,cible.p),haut=height(s,u.p)>height(s,cible.p);
  let d=force??row[4];const heros=cible.role!==6,soin=d<0;
  if(!soin){if(u.pass)oui.push(['Passe décisive reçue',u.pass]);if(u.boost)oui.push([u.boost>0?'Bonus en attente':'Malus en attente',u.boost])}
  const plus=(titre,v)=>{if(v){d+=v;oui.push([titre,v])}};
  if(heros&&effet!=='area'){
   const allie=voisin(s,u,cible.p);
   if(!soin&&!push){
    if(!u.linked&&gap>=3&&allie)plus(LIENS.cross+' avec '+nom(allie),3);
    else if(u.linked&&gap>=3&&allie)non.push(LIENS.cross+' : synergie déjà utilisée ce tour');
    else if(!u.linked&&gap>=3)non.push(LIENS.cross+' : aucun allié juste à côté de la cible');
    else if(!u.linked&&allie&&max>=3)non.push(LIENS.cross+' : il faut viser à 3 cases ou plus');
   }
   if(soin&&u!==cible){
    if(!cible.shield)non.push(LIENS.mend+' : la cible n’a pas de bouclier');
    else if(u.linked)non.push(LIENS.mend+' : synergie déjà utilisée ce tour');
    else{
     const v=Math.min(5,maxHp(cible)-cible.hp+d-(u.role===2&&cible.hp*2<maxHp(cible)?3:0)-(u.role===15?2:0));
     if(v>0){d-=v;oui.push([LIENS.mend,v])}
    }
   }
  }
  const p=passifDe(u);
  if(soin){
   if(u.role===2){if(cible.hp*2<maxHp(cible)){d-=3;oui.push([p,3])}else non.push(p+' : la cible doit être sous la moitié de ses PV')}
   if(u.role===15){if(cible.shield){d-=2;oui.push([p,2])}else non.push(p+' : la cible n’a pas de bouclier')}
   return {soin,total:-d,oui,non};
  }
  if(u.role===0){if(!u.walked&&gap>=4)plus(p,3);else if(gap>=4)non.push(p+' : tu as déjà marché');else if(!u.walked)non.push(p+' : il faut viser à 4 cases ou plus')}
  if(u.role===3&&effet==='area'){if(plusieurs)plus(p,3);else non.push(p+' : il faut toucher plusieurs ennemis')}
  if(u.role===4&&gap===1){
   if(!s.units.some(o=>o!==cible&&o.hp&&o.team===cible.team&&dist(o.p,cible.p)===1))plus(p,Math.round(d*1.1)-d);
   else non.push(p+' : la cible n’est pas isolée');
  }
  if(u.role===10){if(flow(s,u.p))plus(p,3);else non.push(p+' : tu n’es pas sur un courant')}
  if(u.role===11){if(cible.poison)plus(p,3);else non.push(p+' : la cible n’a pas de venin')}
  if(u.role===13){if(u.hp*2<maxHp(u))plus(p,2);else non.push(p+' : tu dois être sous la moitié de tes PV')}
  if(u.role===14){if(gap>=6)plus(p,2);else if(max>=6)non.push(p+' : il faut viser à 6 cases ou plus')}
  if(cible.role===7&&cible.shield&&gap===1&&effet!=='break')plus(passifDe(cible)+' du Bastion',-2);
  const garde=s.units.find(o=>o.hp&&o.role===1&&o.team===cible.team&&dist(o.p,cible.p)===1);
  if(garde)plus(passifDe(garde)+' du Chevalier',-2);
  if(cible.mark&&cible.marker!==u.id&&s.units[cible.marker]?.team===u.team&&u.items.includes(15))plus('Amulette du guetteur',4);
  if(haut)plus('D’en haut',C.highland.power);
  if(d<1){oui.push(['Minimum 1 dégât',1-d]);d=1}
  if(el&&cible.rune===el){const v=Math.max(1,d-3)-d;plus('Rune '+C.elements[el]+' de la cible',v)}
  if(gap>=2&&C.sheltered(s,cible.p))plus('Abri de la cible',-Math.min(3,d-1));
  if(cible.mark)plus('Cible marquée',8);
  if(push&&!C.mobile(cible))non.push('Trop lourd : le '+nom(cible)+' ne bouge pas');
  else if(push){
   const h=C.preview(s,n,cible.p);
   if(cible.anchor)non.push('Cible amarrée : elle ne bouge pas');
   else if(h?.v&&cible.hp+h.delta>0){
    if(h.dest===cible.p)non.push(push<0&&gap===1?'Déjà à côté de toi : elle ne bouge pas':h.shock?'Bloquée par l’obstacle : elle ne bouge pas':'Passage bloqué : elle ne bouge pas');
    else if(heros&&!h.combo&&!(h.trapDelta&&cible.hp+h.delta+h.trapDelta<=0))non.push(LIENS.pass+' : '+(u.linked?'synergie déjà utilisée ce tour':voisin(s,u,h.dest)?'cet allié a déjà un bonus':'aucun allié à côté de l’arrivée'));
   }
  }
  return {soin,total:d,oui,non};
 }

 // Lignes affichées sous l'aperçu d'un sort : ✓ ce qui compte, ✗ ce qui manque de peu.
 function detail(s,n,p){
  const h=C.preview(s,n,p);if(!h?.v||['trap','summon','relay','jump','blink','mark','shield','ward','bet','boost','speed','fate'].includes(h.effect))return null;
  const signe=v=>(v>0?'+':'−')+Math.abs(v);
  if(h.zone){
   const liste=h.hits.map(q=>[q.v,coup(s,n,q.v,null,h.hits.length>1)]);if(!liste.length)return null;
   const seul=liste.length===1;
   return {oui:liste.flatMap(([v,c])=>c.oui.map(([t,k])=>(seul?'':nom(v)+' · ')+t+' '+signe(k))),non:seul?liste[0][1].non:[]};
  }
  if(!h.v||C.at(s,p)!==h.v)return null;
  const c=coup(s,n,h.v),oui=c.oui.map(([t,k])=>t+' '+signe(k)+(c.soin?' PV':''));
  if(h.shock)oui.push('Choc contre l’obstacle +8');
  if(h.fall!=null)oui.push('Chute +'+C.highland.fall*(height(s,p)-height(s,h.dest)));
  if(h.combo?.type==='pass')oui.push(LIENS.pass+' · '+nom(s.units[h.combo.ally])+' gagne +4');
  return {oui,non:c.non};
 }

 // Raison précise quand le sort ne peut pas viser cette case. null si la cible est valable.
 function refus(s,n,p){
  const h=C.preview(s,n,p);if(h?.v)return null;
  const u=C.active(s),[titre,cout,min,,dmg,,effet]=C.skill(u,n),v=C.at(s,p),d=dist(u.p,p),mur=C.maps[s.map].walls.includes(p);
  if(h?.zone)return 'Aucun ennemi dans la zone.';
  if(!u.spells[n])return titre+' n’est pas appris.';
  if(C.cooldown(u,n))return titre+' se recharge.';
  if((u.used||0)&(1<<n)||effet==='drain'&&u.drained)return titre+' est déjà lancé ce tour.';
  if(u.ap<cout)return 'Il te manque '+(cout-u.ap)+' PA.';
  if(d<min)return min>1?'Trop près · il faut viser à '+min+' cases ou plus.':'Tu ne peux pas viser ta propre case.';
  if(d>C.reach(s,u,n,p))return 'Hors de portée · '+d+' cases sur '+C.reach(s,u,n,p)+'.';
  if(effet==='jump'||effet==='blink')return mur?'Impossible d’arriver sur un obstacle.':'Cette case est occupée.';
  if(!C.visible(s,u.p,p))return 'À portée, mais la ligne de vue est bloquée.';
  if(effet==='relay')return 'Vise une de tes créatures.';
  if(effet==='area')return 'Impossible de viser un obstacle.';
  if(effet==='trap'||effet==='summon'){
   if(mur||v)return 'Il faut une case libre.';
   if(s.traps.some(t=>t.p===p))return 'Un piège occupe déjà cette case.';
   return effet==='trap'?'Ton équipe a déjà 2 pièges posés.':'Tu as déjà 2 créatures.';
  }
  const ennemi=effet==='mark'||dmg>0&&!['ward','bet','boost','speed','fate','shield'].includes(effet);
  if(!v)return 'Personne sur cette case.';
  if(ennemi!==(v.team!==u.team))return ennemi?'Ce sort vise un ennemi.':'Ce sort vise un allié.';
  if(effet==='mark')return 'Cette cible est déjà marquée.';
  if(effet==='venom')return 'Cette cible a déjà du venin.';
  if(effet==='shield')return 'Cette cible a déjà un bouclier.';
  if(['ward','bet','boost','speed','fate'].includes(effet)){
   if(v.role===6)return 'Ce sort ne marche pas sur une créature.';
   if(effet==='ward')return 'Son bouclier est déjà au maximum.';
   if(effet==='speed')return 'Ce sort marche sur toi seulement.';
   return effet==='fate'&&v.shield?'Cette cible a déjà un bouclier.':'Un bonus ou un malus attend déjà sur cette cible.';
  }
  if(dmg<0)return 'Déjà au maximum de ses PV.';
  return 'Cible impossible.';
 }

 // Conseils : une seule carte à la fois, chaque règle une seule fois, au moment où elle sert.
 const CONSEILS={
  marée:['Choc de marée','Le courant va te jeter contre un obstacle en fin de manche : 8 dégâts. Change de case, ou choisis Amarrer pour 1 PA.'],
  relève:['La Relève','Un allié à mi-vie ou moins est juste à côté. Amarrer lui donne un bouclier de 12 et 1 PA de plus à son prochain tour. Une seule fois par héros.'],
  courant:['Le courant','Tu es sur un courant. En fin de manche, il te déplacera d’une case dans le sens des flèches. Amarrer, pour 1 PA, te garde sur place.'],
  tacle:['Le tacle','Un ennemi te tient : te déplacer coûte 1 PM de plus tant qu’il est à côté de toi.'],
  cross:['Synergie · Tir croisé','Un allié est juste à côté de ta cible et tu vises à 3 cases ou plus : 3 dégâts de plus. Une synergie par héros et par tour.'],
  pass:['Synergie · Passe décisive','Tu déplaces l’ennemi à côté d’un allié : la prochaine attaque de cet allié gagne 4 dégâts. Une synergie par héros et par tour.'],
  mend:['Synergie · Raccommodage','Ta cible a un bouclier : ton soin rend jusqu’à 5 PV de plus. Une synergie par héros et par tour.'],
  choc:['Le choc','Pousser un ennemi contre un obstacle lui inflige 8 dégâts de plus.'],
  chute:['La chute','Faire tomber un ennemi lui inflige 6 dégâts de plus par niveau.'],
  hauteur:['Frapper d’en haut','Tu es plus haut que ta cible : 2 dégâts de plus.'],
  abri:['L’abri','Ta cible est juste à côté d’un obstacle : elle subit 3 dégâts de moins quand on l’attaque à 2 cases ou plus. Tu peux t’abriter aussi.']
 };
 const CLE='brise-lames.conseils.v1';
 let vus=null,ouvert=null;
 const lire=()=>vus||(vus=new Set(readList(CLE).filter(k=>typeof k==='string')));
 const garder=()=>persist(CLE,[...vus]);
 // Règles en jeu dans la situation, de la plus urgente à la moins urgente.
 function sujets(s,cible=null){
  const u=C.active(s),l=[],{dest,hit}=C.driftInfo(s,u);
  if(cible?.v){
   if(cible.combo)l.push(cible.combo.type);
   if(cible.shock==='push')l.push('choc');
   if(cible.fall!=null)l.push('chute');
   const coups=cible.zone?cible.hits:[cible];
   if(coups.some(q=>q.high)&&C.highland.power)l.push('hauteur');
   if(coups.some(q=>q.cover))l.push('abri');
   return l;
  }
  if(hit)l.push('marée');
  if(C.rescueTarget(s,u))l.push('relève');
  if(!hit&&dest!==u.p)l.push('courant');
  if(C.tackle(s,u)&&u.mp)l.push('tacle');
  return l;
 }
 function fermer(){ouvert=null;const c=document.getElementById('conseil');if(c)c.hidden=true}
 // Choisit l'endroit qui cache le moins de héros : sous la manche, à côté d'elle, ou sous la marée.
 function placer(c){
  c.removeAttribute('style');if(innerWidth<=710||innerHeight<=540||vertical.matches)return;
  const mer=c.parentNode.getBoundingClientRect(),q=document.getElementById('round').getBoundingClientRect(),t=document.getElementById('tide').getBoundingClientRect(),w=c.offsetWidth;
  const places=[[q.left-mer.left,q.bottom-mer.top+8],[q.right-mer.left+8,10],[t.right-mer.left-w,t.bottom-mer.top+8],[t.left-mer.left-w-8,10]];
  const heros=[...document.querySelectorAll('#arena .fighter,#arena [id^="tag"]')].map(e=>e.getBoundingClientRect());
  let mieux=null;
  for(const [g,h] of places){
   c.style.left=g+'px';c.style.top=h+'px';const b=c.getBoundingClientRect();
   const n=heros.filter(r=>r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top).length;
   if(!mieux||n<mieux[2])mieux=[g,h,n];
  }
  c.style.left=mieux[0]+'px';c.style.top=mieux[1]+'px';
 }
 // tour : repère du tour en cours ; la carte se ferme quand il change.
 function conseille(s,cible,tour,permis){
  if(ouvert&&(ouvert.tour!==tour||!permis))fermer();
  if(!permis||lire().has('non'))return;
  const k=sujets(s,cible).find(q=>!vus.has(q));
  // Une règle vue en visant remplace un conseil de début de tour déjà lu.
  if(!k||ouvert&&(!cible||ouvert.vise))return;
  vus.add(k);garder();ouvert={tour,vise:!!cible};
  const c=document.getElementById('conseil'),[titre,texte]=CONSEILS[k];
  c.innerHTML='<b></b><p></p><div><button type="button" class="ok">Compris</button><button type="button" class="stop">Ne plus afficher</button></div>';
  c.firstChild.textContent=titre;c.children[1].textContent=texte;c.hidden=false;placer(c);
  c.querySelector('.ok').onclick=fermer;
  c.querySelector('.stop').onclick=()=>{vus.add('non');garder();fermer()};
 }
 function recommencer(){vus=new Set();garder();fermer()}
 function affiche(el,d){
  if(!d||!d.oui.length&&!d.non.length)return;
  const ul=document.createElement('ul');ul.className='pourquoi';
  for(const [liste,classe,signe] of [[d.oui.slice(0,6),'oui','✓ '],[d.non.slice(0,2),'non','✗ ']])for(const t of liste){const li=document.createElement('li');li.className=classe;li.textContent=signe+t;ul.append(li)}
  el.append(ul);
 }
 return {coup,detail,refus,sujets,conseille,recommencer,affiche,fermer,placer,CONSEILS};
})();
