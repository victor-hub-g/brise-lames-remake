// node pilote.mjs http://127.0.0.1:8142/banc.html planche.mjs sortie LxH, avec PLANCHES = JSON [[nom de l'image, lignes, options], ...]
import { readFileSync } from 'node:fs';
export default async ({ js, photo, attendre }) => { for (let i = 0; i < 60 && !(await js('!!(window.B&&B.pret)')); i++) await attendre(200); for (const [nom, L, o] of JSON.parse(readFileSync(process.env.PLANCHES, 'utf8'))) { console.log(nom, await js(`B.planche(${JSON.stringify(L)},${JSON.stringify(o || {})})`)); await photo(nom, 90); } };
