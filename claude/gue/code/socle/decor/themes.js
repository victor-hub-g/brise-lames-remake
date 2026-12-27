// Les trois lieux de Clement : couleurs relevees sur ses decors (dos-decor, glace-decor, faille-decor).
export const NIV = .42;
export const THEMES = [
  { cle: 'gue', nom: 'Le Gué des runes', lieu: 'la taverne',
    ciel: ['#1b86b4', '#58bcd2', '#d6f1ec'], nuage: '#ffffff', nuit: 0, brume: ['#a9dbe0', 34, 105],
    soleil: ['#fff0d2', 3.2, [-.20, .76, .62]], hemi: ['#d9f1f4', '#dba684', 1.75], contre: ['#8fdcff', .9], expo: .98, papier: [1.28, 1.24, 1.20], lueur: [.22, .5, 1.0],
    clair: '#f5dcbc', fonce: '#c1624a', bas: .40, mer: ['#0f6f9e', '#2fa6c4', '#dff6f4'], eau: ['#0c5c8c', '#2fa3c9', '#eafcff'], lave: 0,
    mur: '#ffedc4', poutre: '#39505a', toit: ['#2d6474', '#356f7d', '#27596a'], vitre: ['#ffd98a', 1.1], sol: ['#4f8f45', '#3d7a3e', '#6aa64f'], pilier: '#2f6d72', rambarde: '#4b3a2c', dore: '#e8b13c', barque: 0 },
  { cle: 'iles', nom: 'Les Îles de givre', lieu: 'la pêcherie',
    ciel: ['#070d2e', '#1b2c6b', '#5f79b8'], nuage: '#6b86c9', nuit: 1, brume: ['#6c82bb', 30, 100],
    soleil: ['#c3d6ff', 2.3, [-.20, .76, .62]], hemi: ['#8ba7f4', '#6a5a88', 1.45], contre: ['#6dffc0', .75], expo: 1.08, papier: [.98, 1.05, 1.28], lampe: .42, lueur: [.30, .55, 1.0],
    clair: '#f2f8ff', fonce: '#bf8f9d', bas: .46, mer: ['#0b2f5c', '#1f6a93', '#cfeaf6'], eau: ['#083e6b', '#1f7fae', '#e9fbff'], lave: 0,
    mur: '#8a6a50', poutre: '#4a352b', toit: ['#eef4ff', '#dfe9fb', '#f7faff'], vitre: ['#ffb84d', 3.2], sol: ['#eef4ff', '#dbe6f8', '#ffffff'], pilier: '#5d4433', rambarde: '#5a4030', dore: '#c9a45a', barque: 1 },
  { cle: 'faille', nom: 'La Faille ardente', lieu: 'la forge',
    ciel: ['#2c0c14', '#8f2a12', '#ffb04a'], nuage: '#6b1f16', nuit: .35, brume: ['#8a3a26', 30, 96],
    soleil: ['#ffd9b0', 2.5, [-.20, .76, .62]], hemi: ['#d6a49a', '#6b414c', 1.30], contre: ['#ff6a2a', 1.3], expo: .98, papier: [1.30, 1.12, 1.02], lueur: [.30, .5, 1.0],
    clair: '#f1dcc6', fonce: '#a55c50', bas: .34, mer: ['#17324c', '#3a5f73', '#ffc79a'], eau: ['#3a0a04', '#ff5a12', '#ffd25a'], lave: 1,
    mur: '#c9a883', poutre: '#4c3027', toit: ['#645a5a', '#554c4e', '#716463'], vitre: ['#ff9a2e', 3], sol: ['#5b4643', '#6c4f45', '#463638'], pilier: '#4c352c', rambarde: '#5a3d2c', dore: '#b98a4a', barque: 0 },
];
