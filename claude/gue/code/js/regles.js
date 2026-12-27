// Le pont vers les regles de Clement : ses quatre fichiers sont executes tels quels, sans une retouche. Marche dans la page, dans l'ouvrier de l'IA et dans node.
export const FICHIERS = ['combat', 'aide', 'ia', 'placement'];
export const TEXTE = t => `const readList=()=>[],persist=()=>true,vertical={matches:false};${t.combat};${t.aide};${t.ia};${t.placement};return {C:Combat,A:Aide,IA:Adversaire,PL:Placement}`;
export const charger = t => Function('globalThis', TEXTE(t))({});
// Les deux camps. sorts : ceux qui sont appris (le premier l'est toujours). Budget de Clement : 6 000 par equipe, verifie par son moteur.
export const HEROS = {
  Chevalier: { role: 1, sorts: ['Estoc', 'Heurtoir', 'Bond', 'Parade', 'Grand arc'] }, Archer: { role: 0, sorts: ['Tir précis', 'Bourrasque', 'Marque', 'Repli', 'Pluie de traits'] },
  Mage: { role: 3, sorts: ['Braise', 'Nova', 'Éclipse', 'Onde', 'Météore'] }, Corsaire: { role: 10, sorts: ['Coup de crochet', 'Grappin', 'Déferlante', 'Abordage', 'Maelström'] } };
export const GOBELINS = {
  Costaud: { role: 13, nom: 'Le Costaud', sorts: ['Hache', 'Ruée', 'Rugissement', 'Fendoir'], noms: { Hache: 'Coup de clé', Ruée: 'Ruée', Rugissement: 'Grosse colère', Fendoir: 'Grand coup de clé' } },
  Petit: { role: 14, nom: 'Le Petit', sorts: ['Salve', 'Brèche', 'Mortier'], noms: { Salve: 'Salve de boulons', Brèche: 'Boulon perceur', Mortier: 'Pluie de boulons' } },
  Cheffe: { role: 12, nom: 'La Cheffe', sorts: ['Accord', 'Refrain', 'Berceuse', 'Dissonance'], noms: { Accord: 'Coup de gueule', Refrain: 'Au boulot !', Berceuse: 'Pause casse-croûte', Dissonance: 'Dégagez !' } } };
export const kit = (C, h) => ({ role: h.role, kit: { ...C.blank(), items: h.items ? C.blank().items.map((v, i) => h.items[i] ?? v) : C.blank().items, spells: C.roles[h.role].skills.map((k, i) => !i || h.sorts.includes(k[0])) } });
