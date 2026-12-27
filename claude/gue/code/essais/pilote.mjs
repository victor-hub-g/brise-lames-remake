// Ouvre le jeu dans Edge sans écran, sur la carte graphique, et joue un scénario : node pilote.mjs page.html|https://… scenario.mjs dossier-de-sortie [LxH]. NAVIGATEUR=chemin pour un autre navigateur
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [page, scenario, sortie, taille = '1600x900'] = process.argv.slice(2), [L, H] = taille.split('x').map(Number), port = 15000 + process.pid % 4000, adresse = /^https?:/.test(page) ? page : pathToFileURL(page).href;
mkdirSync(sortie, { recursive: true });
const p = spawn(process.env.NAVIGATEUR || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--user-data-dir=${sortie}/profil-${process.pid}`, '--no-first-run', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio', `--window-size=${L},${H}`, '--force-device-scale-factor=1', '--hide-scrollbars', `--remote-debugging-port=${port}`, adresse], { stdio: 'ignore' });
const attendre = ms => new Promise(r => setTimeout(r, ms)), journal = [];
let n = 0, s; const suites = new Map();
const cdp = (method, params = {}) => new Promise((ok, non) => { const id = ++n; suites.set(id, [ok, non]); s.send(JSON.stringify({ id, method, params })); });
try {
  let cible; for (let i = 0; i < 80 && !cible; i++) { await attendre(250); try { cible = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page' && x.url.startsWith(adresse.slice(0, 5))); } catch {} }
  s = new WebSocket(cible.webSocketDebuggerUrl); await new Promise(r => (s.onopen = r));
  s.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const [ok, non] = suites.get(m.id); suites.delete(m.id); m.error ? non(Error(m.error.message)) : ok(m.result); } else if (m.method === 'Runtime.exceptionThrown') journal.push('ERREUR ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 600)); else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'log'].includes(m.params.type)) journal.push(m.params.type + ' ' + m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 600)); };
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width: L, height: H, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.reload'); await attendre(800);
  const js = async expression => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const photo = async (nom, qualite = 88) => { const { data } = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: qualite }); writeFileSync(`${sortie}/${nom}.jpg`, Buffer.from(data, 'base64')); };
  const souris = (type, x, y, o = {}) => cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...o });
  const clic = async (x, y) => { await souris('mouseMoved', x, y, { button: 'none' }); await attendre(60); await souris('mousePressed', x, y); await souris('mouseReleased', x, y); };
  const r = await (await import(pathToFileURL(scenario).href)).default({ js, photo, attendre, clic, souris, cdp, journal });
  if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1));
} catch (e) { console.log('ECHEC', e.message); } finally { console.log([...new Set(journal)].slice(0, 25).join('\n')); try { await cdp('Browser.close'); } catch {} p.kill(); process.exit(0); }
