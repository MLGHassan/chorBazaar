// yarn/bead customizer: svg templates split into zones, each zone gets a colour (and bead style)

export const YARN = [
  { id: 'lilac', name: 'Lilac Dream', hex: '#C9B6F2' },
  { id: 'rose', name: 'Rose Milk', hex: '#F6B8D1' },
  { id: 'mint', name: 'Mint Fizz', hex: '#A8E2C9' },
  { id: 'butter', name: 'Butter Cake', hex: '#FCE3A0' },
  { id: 'sky', name: 'Baby Sky', hex: '#B5D4F7' },
  { id: 'peach', name: 'Peach Sorbet', hex: '#FBC6A8' },
  { id: 'cream', name: 'Cloud Cream', hex: '#FFF6E6' },
  { id: 'sage', name: 'Fairy Sage', hex: '#B9CDA8' },
  { id: 'coral', name: 'Coral Kiss', hex: '#F59A9A' },
  { id: 'cocoa', name: 'Cocoa Bean', hex: '#B08C7A' },
  { id: 'dove', name: 'Dove Grey', hex: '#C9C6CF' },
  { id: 'plum', name: 'Twilight Plum', hex: '#8E74B8' },
];
export const METALS = [
  { id: 'gold', name: 'Soft Gold', hex: '#E6C26B' },
  { id: 'silver', name: 'Moon Silver', hex: '#D3D6DE' },
  { id: 'rosegold', name: 'Rose Gold', hex: '#E8B3A0' },
];
export const BEAD_STYLES = [
  { id: 'pearl', name: 'Pearl' },
  { id: 'crystal', name: 'Faceted crystal' },
  { id: 'glass', name: 'Glass' },
  { id: 'matte', name: 'Matte' },
  { id: 'heart', name: 'Heart' },
];

const z = (id, label, type, color, style) => ({ id, label, type, default: style ? { color, style } : { color } });
export const TEMPLATES = [
  { id: 'bunny', name: 'Amigurumi bunny', kind: 'yarn', zones: [z('body', 'Body & head', 'yarn', 'lilac'), z('ears', 'Inner ears', 'yarn', 'rose'), z('belly', 'Belly patch', 'yarn', 'cream'), z('bow', 'Bow', 'yarn', 'mint')] },
  { id: 'bear', name: 'Amigurumi bear', kind: 'yarn', zones: [z('fur', 'Fur', 'yarn', 'cocoa'), z('muzzle', 'Muzzle', 'yarn', 'cream'), z('ears', 'Inner ears', 'yarn', 'rose'), z('scarf', 'Scarf', 'yarn', 'sage')] },
  { id: 'hat', name: 'Bucket hat', kind: 'yarn', zones: [z('crown', 'Crown', 'yarn', 'rose'), z('brim', 'Brim', 'yarn', 'mint'), z('band', 'Band', 'yarn', 'cream'), z('motif', 'Strawberries', 'yarn', 'coral')] },
  { id: 'cardigan', name: 'Granny-square cardigan', kind: 'yarn', zones: [z('squareA', 'Square colour 1', 'yarn', 'butter'), z('squareB', 'Square colour 2', 'yarn', 'lilac'), z('squareC', 'Square colour 3', 'yarn', 'mint'), z('trim', 'Trim & edging', 'yarn', 'cream')] },
  { id: 'bracelet', name: 'Beaded bracelet', kind: 'bead', zones: [z('beadsA', 'Bead set 1', 'bead', 'rose', 'pearl'), z('beadsB', 'Bead set 2', 'bead', 'lilac', 'glass'), z('accent', 'Centre bead', 'bead', 'mint', 'heart'), z('metal', 'Clasp', 'metal', 'gold')] },
  { id: 'necklace', name: 'Fairy choker', kind: 'bead', zones: [z('metal', 'Chain', 'metal', 'gold'), z('beadsA', 'Bead set 1', 'bead', 'cream', 'pearl'), z('beadsB', 'Bead set 2', 'bead', 'sky', 'crystal'), z('pendant', 'Pendant', 'bead', 'lilac', 'crystal')] },
  { id: 'earrings', name: 'Drop earrings', kind: 'bead', zones: [z('drop', 'Drop bead', 'bead', 'sky', 'glass'), z('accent', 'Top bead', 'bead', 'rose', 'pearl'), z('metal', 'Hooks', 'metal', 'silver')] },
];

export const templateById = (id) => TEMPLATES.find((t) => t.id === id);
const yarnHex = (id) => (YARN.find((s) => s.id === id) || YARN[0]).hex;
const metalHex = (id) => (METALS.find((s) => s.id === id) || METALS[0]).hex;
export const swatchName = (zoneType, id) => (zoneType === 'metal' ? METALS : YARN).find((s) => s.id === id)?.name || id;
export const styleName = (id) => BEAD_STYLES.find((s) => s.id === id)?.name || id;

export const defaultConfig = (templateId) => {
  const t = templateById(templateId);
  return t ? Object.fromEntries(t.zones.map((zz) => [zz.id, { ...zz.default }])) : {};
};

export function cleanCustomizerSettings(s) {
  if (!s || !s.enabled) return null;
  const t = templateById(s.template);
  if (!t) throw new Error('Pick a silhouette for the customizer.');
  const swatches = (Array.isArray(s.swatches) ? s.swatches : []).filter((id) => YARN.some((y) => y.id === id));
  if (swatches.length < 2) throw new Error('Offer at least 2 yarn colours in the customizer.');
  const beadStyles = t.kind === 'bead' ? (Array.isArray(s.beadStyles) ? s.beadStyles : []).filter((id) => BEAD_STYLES.some((b) => b.id === id)) : [];
  if (t.kind === 'bead' && !beadStyles.length) throw new Error('Offer at least one bead style.');
  const extraCost = Math.max(0, Math.min(1e6, Math.round(Number(s.extraCost) || 0)));
  return { enabled: true, template: t.id, swatches, beadStyles, extraCost };
}

// make sure the buyer only picked colours/styles the seller offers
export function cleanCustomConfig(settings, config) {
  const t = templateById(settings?.template);
  if (!t) throw new Error('This item cannot be customized.');
  const out = {};
  for (const zone of t.zones) {
    const v = (config && config[zone.id]) || {};
    if (zone.type === 'metal') {
      if (!METALS.some((m) => m.id === v.color)) throw new Error(`Pick a metal for ${zone.label}.`);
      out[zone.id] = { color: v.color };
    } else {
      if (!settings.swatches.includes(v.color)) throw new Error(`Pick an offered colour for ${zone.label}.`);
      out[zone.id] = { color: v.color };
      if (zone.type === 'bead') {
        if (!settings.beadStyles.includes(v.style)) throw new Error(`Pick an offered bead style for ${zone.label}.`);
        out[zone.id].style = v.style;
      }
    }
  }
  return out;
}

export function startingConfig(settings) {
  const t = templateById(settings?.template);
  if (!t) return {};
  const cfg = defaultConfig(t.id);
  t.zones.forEach((zone, i) => {
    if (zone.type === 'metal') return;
    if (!settings.swatches.includes(cfg[zone.id].color)) cfg[zone.id].color = settings.swatches[i % settings.swatches.length];
    if (zone.type === 'bead' && !settings.beadStyles.includes(cfg[zone.id].style)) cfg[zone.id].style = settings.beadStyles[0];
  });
  return cfg;
}

export const describeConfig = (templateId, config) => {
  const t = templateById(templateId);
  if (!t) return [];
  return t.zones.map((zone) => {
    const v = config?.[zone.id] || zone.default;
    return { zone: zone.id, label: zone.label, color: swatchName(zone.type, v.color), hex: zone.type === 'metal' ? metalHex(v.color) : yarnHex(v.color), style: v.style ? styleName(v.style) : null };
  });
};

// drawing
const INK = '#6E5A93';
const OUT = `stroke="${INK}" stroke-opacity=".35" stroke-width="2"`;

function bead(cx, cy, r, style, hex) {
  const hl = `<circle cx="${cx - r * 0.35}" cy="${cy - r * 0.38}" r="${r * 0.3}" fill="#fff" opacity=".75"/>`;
  switch (style) {
    case 'crystal': {
      const pts = Array.from({ length: 8 }, (_, i) => { const a = (Math.PI / 4) * i + Math.PI / 8; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
      return `<polygon points="${pts}" fill="${hex}" ${OUT}/><polygon points="${cx},${cy - r * 0.55} ${cx + r * 0.55},${cy} ${cx},${cy + r * 0.55} ${cx - r * 0.55},${cy}" fill="#fff" opacity=".45"/><path d="M${cx - r} ${cy}L${cx + r} ${cy}M${cx} ${cy - r}L${cx} ${cy + r}" stroke="#fff" stroke-opacity=".6" stroke-width="1"/>`;
    }
    case 'glass':
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${hex}" fill-opacity=".62" stroke="${hex}" stroke-width="2.5"/><path d="M${cx - r * 0.6} ${cy - r * 0.1} A${r * 0.62} ${r * 0.62} 0 0 1 ${cx - r * 0.05} ${cy - r * 0.62}" stroke="#fff" stroke-width="${Math.max(1.5, r * 0.18)}" fill="none" stroke-linecap="round" opacity=".9"/>`;
    case 'matte':
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${hex}" ${OUT}/>`;
    case 'heart': {
      const s = r / 10;
      return `<path transform="translate(${cx - 10 * s} ${cy - 9 * s}) scale(${s})" d="M10 18 C3 12 0 9 0 5 A5 5 0 0 1 10 3 A5 5 0 0 1 20 5 C20 9 17 12 10 18Z" fill="${hex}" ${OUT}/><circle cx="${cx - r * 0.4}" cy="${cy - r * 0.35}" r="${r * 0.18}" fill="#fff" opacity=".8"/>`;
    }
    default: // pearl
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${hex}" ${OUT}/>${hl}`;
  }
}

const sparkle = `<g fill="#fff" opacity=".9"><path d="M30 32 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z"/><path d="M206 196 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z"/><circle cx="208" cy="36" r="3"/></g>`;

const DRAW = {
  bunny: (c, zone) => `
    ${zone('body', `<ellipse cx="94" cy="62" rx="17" ry="44" transform="rotate(-12 94 62)" fill="${c.body}" ${OUT}/><ellipse cx="146" cy="62" rx="17" ry="44" transform="rotate(12 146 62)" fill="${c.body}" ${OUT}/>`)}
    ${zone('ears', `<ellipse cx="94" cy="62" rx="8" ry="31" transform="rotate(-12 94 62)" fill="${c.ears}"/><ellipse cx="146" cy="62" rx="8" ry="31" transform="rotate(12 146 62)" fill="${c.ears}"/>`)}
    ${zone('body', `<ellipse cx="120" cy="176" rx="52" ry="50" fill="${c.body}" ${OUT}/><ellipse cx="70" cy="168" rx="14" ry="22" transform="rotate(25 70 168)" fill="${c.body}" ${OUT}/><ellipse cx="170" cy="168" rx="14" ry="22" transform="rotate(-25 170 168)" fill="${c.body}" ${OUT}/><ellipse cx="96" cy="220" rx="20" ry="12" fill="${c.body}" ${OUT}/><ellipse cx="144" cy="220" rx="20" ry="12" fill="${c.body}" ${OUT}/><circle cx="120" cy="108" r="46" fill="${c.body}" ${OUT}/>`)}
    ${zone('belly', `<ellipse cx="120" cy="184" rx="30" ry="32" fill="${c.belly}" ${OUT}/>`)}
    <g stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none"><path d="M82 96 Q120 86 158 96 M78 114 Q120 104 162 114 M80 132 Q120 124 160 132"/></g>
    <circle cx="104" cy="104" r="5" fill="#4A3A66"/><circle cx="136" cy="104" r="5" fill="#4A3A66"/><circle cx="106" cy="102" r="1.6" fill="#fff"/><circle cx="138" cy="102" r="1.6" fill="#fff"/>
    <ellipse cx="96" cy="118" rx="7" ry="4" fill="#F49BBE" opacity=".6"/><ellipse cx="144" cy="118" rx="7" ry="4" fill="#F49BBE" opacity=".6"/>
    <path d="M115 114 L125 114 L120 120Z" fill="#E07AA5"/><path d="M120 120 Q114 127 109 124 M120 120 Q126 127 131 124" stroke="#4A3A66" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    ${zone('bow', `<path d="M120 150 L94 138 L96 164Z" fill="${c.bow}" ${OUT}/><path d="M120 150 L146 138 L144 164Z" fill="${c.bow}" ${OUT}/><circle cx="120" cy="151" r="7" fill="${c.bow}" ${OUT}/>`)}`,

  bear: (c, zone) => `
    ${zone('fur', `<circle cx="80" cy="64" r="22" fill="${c.fur}" ${OUT}/><circle cx="160" cy="64" r="22" fill="${c.fur}" ${OUT}/>`)}
    ${zone('ears', `<circle cx="80" cy="64" r="11" fill="${c.ears}"/><circle cx="160" cy="64" r="11" fill="${c.ears}"/>`)}
    ${zone('fur', `<ellipse cx="120" cy="180" rx="54" ry="48" fill="${c.fur}" ${OUT}/><ellipse cx="68" cy="174" rx="15" ry="24" transform="rotate(25 68 174)" fill="${c.fur}" ${OUT}/><ellipse cx="172" cy="174" rx="15" ry="24" transform="rotate(-25 172 174)" fill="${c.fur}" ${OUT}/><ellipse cx="94" cy="222" rx="21" ry="12" fill="${c.fur}" ${OUT}/><ellipse cx="146" cy="222" rx="21" ry="12" fill="${c.fur}" ${OUT}/><circle cx="120" cy="106" r="50" fill="${c.fur}" ${OUT}/>`)}
    ${zone('muzzle', `<ellipse cx="120" cy="124" rx="24" ry="17" fill="${c.muzzle}" ${OUT}/><ellipse cx="120" cy="190" rx="26" ry="24" fill="${c.muzzle}" opacity=".9"/>`)}
    <circle cx="101" cy="100" r="5" fill="#4A3A66"/><circle cx="139" cy="100" r="5" fill="#4A3A66"/><circle cx="103" cy="98" r="1.6" fill="#fff"/><circle cx="141" cy="98" r="1.6" fill="#fff"/>
    <ellipse cx="120" cy="117" rx="8" ry="5.5" fill="#4A3A66"/><path d="M120 123 L120 130 M120 130 Q113 135 108 131 M120 130 Q127 135 132 131" stroke="#4A3A66" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    ${zone('scarf', `<path d="M74 146 Q120 168 166 146 L168 160 Q120 184 72 160Z" fill="${c.scarf}" ${OUT}/><path d="M142 160 L156 204 L138 206 L130 166Z" fill="${c.scarf}" ${OUT}/><path d="M80 154 L82 164 M96 160 L97 170 M112 163 L112 173 M128 163 L128 173 M144 160 L143 170 M160 154 L158 164" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>`)}`,

  hat: (c, zone) => `
    ${zone('brim', `<path d="M24 158 Q120 120 216 158 Q212 190 120 186 Q28 190 24 158Z" fill="${c.brim}" ${OUT}/><path d="M36 164 Q120 140 204 164" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="5 5" fill="none"/>`)}
    ${zone('crown', `<path d="M66 150 Q66 72 120 66 Q174 72 174 150Z" fill="${c.crown}" ${OUT}/><g stroke="#fff" stroke-opacity=".4" stroke-width="2" fill="none"><path d="M74 104 Q120 92 166 104 M70 124 Q120 114 170 124 M82 84 Q120 74 158 84"/></g>`)}
    ${zone('band', `<path d="M66 132 Q120 122 174 132 L174 150 Q120 140 66 150Z" fill="${c.band}" ${OUT}/>`)}
    ${zone('motif', [[96, 92], [132, 84], [150, 108], [108, 114], [84, 112]].map(([x, y]) => `<path transform="translate(${x - 8} ${y - 8})" d="M8 17 C1 11 0 6 3 3 Q8 0 13 3 C16 6 15 11 8 17Z" fill="${c.motif}" ${OUT}/><path transform="translate(${x - 8} ${y - 8})" d="M4 3 L8 0 L12 3" stroke="#7CBF8E" stroke-width="2.5" fill="none" stroke-linecap="round"/>`).join(''))}`,

  cardigan: (c, zone, uid) => {
    const shape = 'M80 44 L102 36 Q120 56 138 36 L160 44 L208 94 L184 122 L166 106 L166 214 L74 214 L74 106 L56 122 L32 94 Z';
    const cols = [c.squareA, c.squareB, c.squareC];
    const keys = ['squareA', 'squareB', 'squareC'];
    const groups = { squareA: '', squareB: '', squareC: '' };
    for (let x = 26, i = 0; x < 214; x += 24, i++) {
      for (let y = 30, j = 0; y < 216; y += 24, j++) {
        const k = (i + j) % 3;
        groups[keys[k]] += `<rect x="${x}" y="${y}" width="24" height="24" fill="${cols[k]}"/><rect x="${x + 7}" y="${y + 7}" width="10" height="10" fill="${cols[(k + 1) % 3]}" opacity=".9"/>`;
      }
    }
    return `<defs><clipPath id="cl${uid}"><path d="${shape}"/></clipPath></defs>
      <g clip-path="url(#cl${uid})">${keys.map((k) => zone(k, groups[k])).join('')}
      <g stroke="#fff" stroke-opacity=".55" stroke-width="1.5">${Array.from({ length: 9 }, (_, i) => `<path d="M${26 + i * 24} 30 V216 M26 ${30 + i * 24} H214"/>`).join('')}</g></g>
      ${zone('trim', `<path d="${shape}" fill="none" stroke="${c.trim}" stroke-width="8" stroke-linejoin="round"/><path d="M120 52 V214" stroke="${c.trim}" stroke-width="9"/><path d="${shape}" fill="none" ${OUT}/>`)}
      ${[86, 120, 154, 188].map((y) => `<circle cx="120" cy="${y}" r="5" fill="#fff" ${OUT}/>`).join('')}`;
  },

  bracelet: (c, zone, _uid, s) => {
    const n = 16; const R = 72; const A = []; const B = [];
    for (let i = 0; i < n; i++) {
      if (i === 4) continue; // where the accent bead sits (bottom)
      const a = (Math.PI * 2 * i) / n;
      const x = 120 + R * Math.cos(a), y = 116 + R * Math.sin(a);
      (i % 2 ? B : A).push([x, y]);
    }
    const ring = `<circle cx="120" cy="116" r="${R}" fill="none" stroke="#CDBFE6" stroke-width="2"/>`;
    return `${ring}
      ${zone('beadsA', A.map(([x, y]) => bead(x, y, 11, s.beadsA, c.beadsA)).join(''))}
      ${zone('beadsB', B.map(([x, y]) => bead(x, y, 11, s.beadsB, c.beadsB)).join(''))}
      ${zone('metal', `<rect x="108" y="34" width="24" height="12" rx="6" fill="${c.metal}" ${OUT}/><path d="M120 188 L120 204" stroke="${c.metal}" stroke-width="3"/><circle cx="120" cy="188" r="4" fill="${c.metal}" ${OUT}/>`)}
      ${zone('accent', bead(120, 214, 16, s.accent, c.accent))}`;
  },

  necklace: (c, zone, _uid, s) => {
    const q = (t) => [(1 - t) ** 2 * 30 + 2 * (1 - t) * t * 120 + t * t * 210, (1 - t) ** 2 * 40 + 2 * (1 - t) * t * 210 + t * t * 40];
    const pts = Array.from({ length: 11 }, (_, i) => q(0.08 + (0.84 * i) / 10));
    return `${zone('metal', `<path d="M30 40 Q120 210 210 40" fill="none" stroke="${c.metal}" stroke-width="4" stroke-linecap="round"/><path d="M30 40 Q120 210 210 40" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="2 5" opacity=".8"/><circle cx="30" cy="40" r="6" fill="${c.metal}" ${OUT}/><circle cx="210" cy="40" r="6" fill="${c.metal}" ${OUT}/><path d="M120 125 L120 166" stroke="${c.metal}" stroke-width="3"/>`)}
      ${zone('beadsA', pts.filter((_, i) => i % 2 === 0 && i !== 5).map(([x, y]) => bead(x, y, 9, s.beadsA, c.beadsA)).join(''))}
      ${zone('beadsB', pts.filter((_, i) => i % 2 === 1 && i !== 5).map(([x, y]) => bead(x, y, 9, s.beadsB, c.beadsB)).join(''))}
      ${zone('pendant', bead(120, 188, 22, s.pendant, c.pendant))}`;
  },

  earrings: (c, zone, _uid, s) => [70, 170].map((x) => `
      ${zone('metal', `<path d="M${x} 72 L${x} 44 Q${x} 26 ${x + 16} 28 Q${x + 28} 32 ${x + 22} 50" fill="none" stroke="${c.metal}" stroke-width="4" stroke-linecap="round"/><path d="M${x} 92 L${x} 128" stroke="${c.metal}" stroke-width="3"/>`)}
      ${zone('accent', bead(x, 82, 11, s.accent, c.accent))}
      ${zone('drop', bead(x, 158, 30, s.drop, c.drop))}`).join(''),
};

const BG = { yarn: ['#FDF0F7', '#EFE8FF'], bead: ['#EEF6FF', '#F6EEFF'] };

// unmade = zones drawn as dashed outlines (used for wip pics in the seed data)
export function renderCustomSvg(templateId, config = {}, opts = {}) {
  const t = templateById(templateId);
  if (!t) return '';
  const uid = (opts.uid || 'x').toString().replace(/[^a-z0-9]/gi, '');
  const unmade = new Set(opts.unmade || []);
  const cfg = { ...defaultConfig(t.id), ...config };
  const colors = {}, styles = {};
  for (const zone of t.zones) {
    const v = cfg[zone.id] || zone.default;
    colors[zone.id] = zone.type === 'metal' ? metalHex(v.color) : yarnHex(v.color);
    styles[zone.id] = v.style || zone.default.style;
  }
  const zone = (id, inner) => {
    const cls = `zone${opts.selected === id ? ' sel' : ''}${unmade.has(id) ? ' unmade' : ''}`;
    const body = unmade.has(id) ? inner.replace(/fill="#[0-9A-Fa-f]{6}"/g, 'fill="#ffffff" fill-opacity=".35"').replace(/<path /g, '<path stroke-dasharray="4 4" ') : inner;
    return `<g class="${cls}" data-zone="${id}">${body}</g>`;
  };
  const [b1, b2] = BG[t.kind];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" class="custom-svg" role="img" aria-label="${t.name} preview">
    <defs><linearGradient id="bg${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b1}"/><stop offset="1" stop-color="${b2}"/></linearGradient></defs>
    <rect width="240" height="240" rx="24" fill="url(#bg${uid})"/>${sparkle}
    ${DRAW[t.id](colors, zone, uid, styles)}</svg>`;
}

export const svgDataUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

export function renderSwatchPhoto(ids, uid = 'sw') {
  const balls = ids.slice(0, 5).map((id, i) => {
    const x = 50 + i * 36, y = 130 + (i % 2) * 34, hex = yarnHex(id);
    return `<circle cx="${x}" cy="${y}" r="30" fill="${hex}" ${OUT}/><path d="M${x - 24} ${y - 8} Q${x} ${y + 6} ${x + 26} ${y - 10} M${x - 22} ${y + 10} Q${x} ${y + 22} ${x + 24} ${y + 6} M${x - 8} ${y - 28} Q${x + 6} ${y} ${x - 4} ${y + 28}" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><defs><linearGradient id="g${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6E6"/><stop offset="1" stop-color="#F3E7D7"/></linearGradient></defs><rect width="240" height="240" fill="url(#g${uid})"/><rect y="170" width="240" height="70" fill="#E9D8C3"/><path d="M20 200 Q60 186 100 204 Q150 222 220 196" stroke="#C9B39A" stroke-width="2" fill="none"/>${balls}<path d="M190 60 L222 210" stroke="#B08C7A" stroke-width="5" stroke-linecap="round"/><circle cx="190" cy="58" r="6" fill="#E6C26B"/>${sparkle}</svg>`;
}

export const renderBeadIcon = (style, colorId = 'lilac') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">${bead(20, 20, 13, style, yarnHex(colorId))}</svg>`;
