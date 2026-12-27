"use strict";
// Phase de placement : zones de départ, rotation de pose et choix des bots. Sans affichage, partagé par le jeu et les mesures.
const Placement=(()=>{
 // Largeur de la zone de chaque camp, en colonnes, pour le Gué, les Îles et la Faille. Le reste est neutre.
 // Mesuré avec les bots : à 3 colonnes, l'équipe qui commence perd trop souvent sur les Îles (38 %).
 const LARGEURS=[3,4,3];
 // 0 = équipe qui joue en premier, 1 = l'autre. L'équipe 1 pose toujours en dernier.
 const ROTATIONS={alterne:[0,1,0,1,0,1],serpent:[0,1,1,0,0,1]};
 const reglages={rotation:'alterne'};
 const x=p=>p%9,y=p=>Math.floor(p/9);
 const zone=(C,map,team,largeur=LARGEURS[map])=>Array.from({length:81},(_,p)=>p).filter(p=>(team?8-x(p):x(p))<largeur&&!C.maps[map].walls.includes(p));
 const rotation=(premier,nom=reglages.rotation)=>ROTATIONS[nom].map(k=>k?1-premier:premier);
 function profil(C,h){
  const u={role:h.role,...C.stats(h.role,h.kit)};let portee=1;
  h.kit.spells.forEach((ok,n)=>{if(ok){const k=C.skill(u,n);if(k[4]>0)portee=Math.max(portee,k[3])}});
  return {portee,mp:u.maxMp,hp:u.maxHp,melee:portee<=3};
 }
 // poses : [{team,h,p}] déjà posés. restants : héros de l'équipe encore à poser. Rend [indice du héros, case].
 function choisir(C,map,team,restants,poses,premier,rand=Math.random,niveau=2,largeur){
  const libres=zone(C,map,team,largeur).filter(p=>!poses.some(q=>q.p===p)),bruit=[3,3,1,.35][niveau]??1;
  const amis=poses.filter(q=>q.team===team),ennemis=poses.filter(q=>q.team!==team).map(q=>({p:q.p,...profil(C,q.h)}));
  const {walls,channels,levels}=C.maps[map];let mieux=null;
  restants.forEach((h,i)=>{
   const m=profil(C,h);
   // Tant que l'adversaire a peu posé, garder ses tireurs pour pouvoir répondre.
   const ordre=(m.melee?1:-1)*(ennemis.length?0:1.2)+m.hp/200;
   for(const p of libres){
    const avance=team?8-x(p):x(p);
    let n=ordre+(m.melee?.9:-.35)*avance+levels[p]*(m.melee?.5:1.2)+(walls.some(w=>C.dist(w,p)===1)?.8:0)-(channels.includes(x(p))?1:0)-.15*Math.abs(y(p)-4);
    for(const a of amis){const d=C.dist(a.p,p);if(d===1)n-=.5;if(d>5)n-=.3*(d-5)}
    for(const e of ennemis){const d=C.dist(e.p,p);if(d<=m.portee+m.mp)n+=team===premier?1.5:1.1;if(d<=e.portee+e.mp)n-=(team===premier?.8:1.3)*(m.hp<125?1.2:.8)}
    n+=rand()*bruit;
    if(!mieux||n>mieux.n)mieux={n,i,p};
   }
  });
  return [mieux.i,mieux.p];
 }
 // Les deux camps posés par les bots. Rend de quoi appeler Combat.duel(map,equipes,cle,premier,cases).
 function automatique(C,map,equipes,premier,rand=Math.random,niveaux=[2,2],nom,largeur){
  const restants=equipes.map(e=>e.slice()),poses=[];
  for(const team of rotation(premier,nom)){
   const [i,p]=choisir(C,map,team,restants[team],poses,premier,rand,niveaux[team],largeur);
   poses.push({team,h:restants[team].splice(i,1)[0],p});
  }
  return bilan(poses);
 }
 const bilan=poses=>({equipes:[0,1].map(t=>poses.filter(q=>q.team===t).map(q=>q.h)),cases:[0,1].map(t=>poses.filter(q=>q.team===t).map(q=>q.p))});
 return {LARGEURS,ROTATIONS,reglages,zone,rotation,choisir,automatique,bilan,profil};
})();
