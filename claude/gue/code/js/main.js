import { FICHIERS } from './regles.js';
import { creerJeu } from './jeu.js';
const charge = document.getElementById('charge'), jauge = k => document.getElementById('jauge').style.setProperty('--k', Math.round(k * 100) + '%');
try {
  if (!window.REGLES) { const r = await fetch('/monde/bernard.glb', { method: 'HEAD' }).catch(() => null); if (r?.ok) window.MONDE_CODEX = '/monde/bernard.glb'; }
  const textes = window.REGLES || Object.fromEntries(await Promise.all(FICHIERS.map(async f => [f, await (await fetch(`/regles/${f}.js`)).text()]))), J = (window.JEU = await creerJeu(document.getElementById('toile'), textes, jauge)); J.accueil(); J.pas(.016); let avant = performance.now(); J.auto_ = true; const boucle = n => { requestAnimationFrame(boucle); if (!J.auto_) { avant = n; return; } const ms = Math.max(0, n - avant); avant = n; J.pas(Math.min(.05, ms / 1000)); if (ms < 400) J.surveille(ms); }; requestAnimationFrame(boucle); jauge(1); charge.classList.add('fini'); J.pret = true;
} catch (e) { console.error(e); charge.querySelector('b').textContent = 'La maquette ne démarre pas dans ce navigateur. Ouvre-la avec Chrome ou Edge.'; charge.querySelector('b').style.fontSize = '20px'; }
