export const shapes = [
  { id: 'round', name: 'Bauble', icon: '●' },
  { id: 'star', name: 'Star', icon: '★' },
  { id: 'tree', name: 'Tree', icon: '▲' },
  { id: 'heart', name: 'Heart', icon: '♥' },
  { id: 'bell', name: 'Bell', icon: '♟' },
  { id: 'snowman', name: 'Snowman', icon: '☃' },
  { id: 'gift', name: 'Gift', icon: '▣' },
  { id: 'stocking', name: 'Stocking', icon: '◒' },
  { id: 'tag', name: 'Tag', icon: '⬟' },
  { id: 'diamond', name: 'Diamond', icon: '◆' },
  { id: 'drop', name: 'Teardrop', icon: '💧︎' },
  { id: 'hexagon', name: 'Hexagon', icon: '⬢' }
]

export const motifs = [
  { id: 'snowflake', name: 'Snowflake', icon: '❄' },
  { id: 'sparkles', name: 'Sparkle', icon: '✦' },
  { id: 'stars', name: 'Stars', icon: '★' },
  { id: 'hearts', name: 'Hearts', icon: '♥' },
  { id: 'fir', name: 'Fir tree', icon: '▲' },
  { id: 'moon', name: 'Moon', icon: '☾' },
  { id: 'none', name: 'None', icon: '—' }
]

export const objectTypes = [
  ...motifs.filter(item => item.id !== 'none'),
  { id: 'dot', name: 'Circle', icon: '●' },
  { id: 'bow', name: 'Bow', icon: '⋈' },
  { id: 'diamond', name: 'Diamond', icon: '◆' },
  { id: 'cross', name: 'Cross', icon: '✚' }
]

export const movableFields = ['text', 'subtitle', 'year', 'motif']
export const styles = [
  { id: 'frame', name: 'Open frame', description: 'See through around the lettering' },
  { id: 'raised', name: 'Raised details', description: 'Solid backing with a raised design' },
  { id: 'silhouette', name: 'Stencil', description: 'Solid backing with cut-through details' }
]
export const frameFontGroups = {
  'Bold & playful': [
    { id: 'lobster', name: 'Lobster' },
    { id: 'oleo-script', name: 'Oleo Script Bold' },
    { id: 'leckerli-one', name: 'Leckerli One' },
    { id: 'berkshire-swash', name: 'Berkshire Swash' },
    { id: 'galada', name: 'Galada' },
    { id: 'pattaya', name: 'Pattaya' }
  ],
  'Flowing script': [
    { id: 'pacifico', name: 'Pacifico' },
    { id: 'cookie', name: 'Cookie' },
    { id: 'courgette', name: 'Courgette' },
    { id: 'damion', name: 'Damion' },
    { id: 'norican', name: 'Norican' },
    { id: 'satisfy', name: 'Satisfy' },
    { id: 'yellowtail', name: 'Yellowtail' },
    { id: 'yesteryear', name: 'Yesteryear' }
  ],
  'Handwritten & brush': [
    { id: 'dancing-script', name: 'Dancing Script Bold' },
    { id: 'caveat-brush', name: 'Caveat Brush' },
    { id: 'kaushan-script', name: 'Kaushan Script' },
    { id: 'merienda', name: 'Merienda Bold' }
  ]
}
const frameFonts = Object.values(frameFontGroups).flat()

export function ornamentFont(design, style = design.style) {
  return style === 'frame' || style === 'frame-docked'
    ? (design.frameFont || 'lobster') + '-latin.woff'
    : 'playfair-latin.woff'
}

export const borders = [
  { id: 'none', name: 'Plain' },
  { id: 'rim', name: 'Continuous rim' },
  { id: 'dots', name: 'Perforated dots' },
  { id: 'stitched', name: 'Stitched edge' }
]

export const hangers = [
  { id: 'loop', name: 'Hanging loop' },
  { id: 'hole', name: 'Punched hole' },
  { id: 'none', name: 'No hanger' }
]

export const colors = [
  { id: 'pine', name: 'Pine', value: '#388063' },
  { id: 'cranberry', name: 'Cranberry', value: '#ad414c' },
  { id: 'frost', name: 'Frost', value: '#89a5c1' },
  { id: 'honey', name: 'Honey', value: '#c19649' },
  { id: 'cream', name: 'Cream', value: '#e0cfac' },
  { id: 'white', name: 'White', value: '#f9faf6' },
  { id: 'plum', name: 'Plum', value: '#896488' },
  { id: 'sage', name: 'Sage', value: '#829575' },
  { id: 'slate', name: 'Slate', value: '#676c75' },
  { id: 'copper', name: 'Copper', value: '#c97c56' }
]

export const price = { amount: 495, currency: 'aud', label: 'A$4.95' }

export const defaults = {
  shape: 'round', text: 'The Wilsons', subtitle: '', year: '2026', motif: 'snowflake',
  color: 'pine', size: 80, thickness: 3, border: 'none', hanger: 'loop', lettering: 100,
  positions: {}, objects: [], cuffColor: 'none', style: 'silhouette', accentColor: 'cranberry', frameFont: 'lobster'
}

export const presets = [
  { name: 'Open snowflake', icon: '❄', design: { style: 'frame', shape: 'round', motif: 'snowflake', color: 'cranberry', year: '',
    positions: { motif: { x: 0, y: 33 } },
    objects: [
      { type: 'snowflake', x: 0, y: -38, radius: 10 },
      ...[[-31,23],[31,23],[-31,-31],[31,-31]].map(([x,y]) => ({ type: 'stars', x, y, radius: 6 }))
    ] } },
  { name: 'Two-colour bauble', icon: '✦', design: { style: 'raised', shape: 'round', motif: 'none', border: 'rim', color: 'pine', accentColor: 'cranberry', year: '',
    objects: [
      { type: 'snowflake', x: 22, y: 22, radius: 10 },
      { type: 'snowflake', x: -23, y: -27, radius: 10 },
      ...[[-25,23],[29,-25],[0,33],[-33,4]].map(([x,y]) => ({ type: 'stars', x, y, radius: 5 }))
    ] } },
  { name: 'Classic Christmas', icon: '❄', design: { shape: 'round', motif: 'snowflake', border: 'dots', color: 'pine' } },
  { name: 'Starry night', icon: '✦', design: { shape: 'star', motif: 'moon', color: 'frost' } },
  { name: 'Gift tag', icon: '◇', design: { shape: 'tag', motif: 'stars', border: 'stitched', hanger: 'hole', color: 'honey' } },
  { name: 'Winter woods', icon: '▲', design: { shape: 'tree', motif: 'fir', color: 'sage', hanger: 'hole' } },
  { name: 'Keepsake heart', icon: '♥', design: { shape: 'heart', motif: 'hearts', color: 'cranberry', border: 'dots' } },
  { name: 'Red stocking', icon: '✦', design: { shape: 'stocking', motif: 'snowflake', color: 'cranberry', cuffColor: 'white', hanger: 'hole' } }
]

export function hasSeparateCuff(design) {
  return (design.style ?? 'silhouette') === 'silhouette' && design.shape === 'stocking' && colors.some(color => color.id === design.cuffColor)
}

const validText = text => typeof text === 'string' && /^[a-zA-Z0-9À-ÖØ-öø-ÿ .,'’&!\-]{0,20}$/u.test(text)
const validPoint = point => point && ['x', 'y'].every(axis =>
  Number.isInteger(point[axis]) && point[axis] >= -48 && point[axis] <= 48)

export function validateDesign(value) {
  if (!value || typeof value !== 'object') return null
  const { shape, text, subtitle = '', year, motif, color, size, thickness,
    border = 'none', hanger = 'loop', lettering = 100, positions = {}, objects = [], cuffColor = 'none',
    style = 'silhouette', accentColor = defaults.accentColor, frameFont = defaults.frameFont } = value
  if (![ [shapes, shape], [motifs, motif], [colors, color], [colors, accentColor], [styles, style], [borders, border], [hangers, hanger] ]
    .every(([options, selected]) => options.some(item => item.id === selected))) return null
  if (style !== 'silhouette' && shape !== 'round') return null
  if (!frameFonts.some(item => item.id === frameFont)) return null
  if (cuffColor !== 'none' && !colors.some(item => item.id === cuffColor)) return null
  if (!validText(text) || !validText(subtitle) || typeof year !== 'string' || !/^\d{0,4}$/.test(year)) return null
  if (!Number.isInteger(size) || size < 60 || size > 100 ||
      !Number.isInteger(thickness) || thickness < 2 || thickness > 5 ||
      !Number.isInteger(lettering) || lettering < 70 || lettering > 110) return null
  if (!positions || typeof positions !== 'object' || Array.isArray(positions) ||
      !Object.entries(positions).every(([key, point]) => movableFields.includes(key) && validPoint(point))) return null
  if (!Array.isArray(objects) || objects.length > 8 ||
      !objects.every(object => validPoint(object) && objectTypes.some(type => type.id === object.type) &&
        Number.isInteger(object.radius) && object.radius >= 3 && object.radius <= 15 &&
        (object.rotation === undefined || (Number.isInteger(object.rotation) && object.rotation >= 0 && object.rotation <= 359)))) return null
  const cleanPositions = Object.fromEntries(Object.entries(positions).map(([key, { x, y }]) => [key, { x, y }]))
  const cleanObjects = objects.map(({ x, y, type, radius, rotation = 0 }) => ({ x, y, type, radius, rotation }))
  return { shape, text: text.trim(), subtitle: subtitle.trim(), year, motif, color, size, thickness, border, hanger, lettering,
    positions: cleanPositions, objects: cleanObjects, cuffColor: shape === 'stocking' ? cuffColor : 'none',
    style, accentColor, frameFont }
}
