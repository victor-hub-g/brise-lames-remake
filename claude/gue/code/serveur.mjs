// Petit serveur local pour travailler sur la maquette : node serveur.mjs [port]. Ne sert que nos fichiers.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
const ici = import.meta.dirname, port = +(process.argv[2] || 8142);
// Les adresses absolues utilisees par le code, et le dossier qui se trouve derriere. L'assembleur lit la meme liste.
export const RACINES = { '/js/': ici + '/js/', '/regles/': ici + '/regles-clement/', '/modeles/': ici + '/modeles/', '/sons/': ici + '/sons/', '/monde/': ici + '/monde/', '/decor/': ici + '/socle/decor/', '/mouvement/': ici + '/socle/mouvement/', '/maquette/': ici + '/socle/maquette/', '/three/': ici + '/node_modules/three/', '/polices/': ici + '/polices/' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg' };
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) createServer(async (q, r) => {
  try {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname); let f = u === '/' ? ici + '/page.html' : /^\/[\w-]+\.(html|css)$/.test(u) ? ici + u : null;
    if (!f) { const k = Object.keys(RACINES).find(k => u.startsWith(k)); if (!k) throw 0; f = path.resolve(RACINES[k], u.slice(k.length)); if (!f.startsWith(path.resolve(RACINES[k]))) throw 0; }
    await stat(f); r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(await readFile(f));
  } catch { r.writeHead(404); r.end(); }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
