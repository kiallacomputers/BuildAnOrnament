import clip from 'polygon-clipping'
import earcut from 'earcut'
import { hasSeparateCuff } from './ornament.mjs'

const closed = points => [...points, points[0]]
const polygon = points => [closed(points.map(point => point.map(value => Math.round(value * 1e6) / 1e6)))]
const ellipse = (x, y, rx, ry = rx, n = 72) => Array.from({ length: n }, (_, i) => {
  const angle = i * 2 * Math.PI / n
  return [x + rx * Math.cos(angle), y + ry * Math.sin(angle)]
})

function roundHangingLoop() {
  // Leave the bottom quarter open so the outer rim closes the hanging hole.
  const arc = radius => Array.from({ length: 37 }, (_, i) => {
    const angle = -Math.PI / 4 + i * Math.PI / 24
    return [radius * Math.cos(angle), 47.6 + radius * Math.sin(angle)]
  })
  return polygon([...arc(8), ...arc(4.35).reverse()])
}

function silhouette(shape, legacy = false) {
  if (shape === 'round') return ellipse(0, -3, 50, 48)
  if (shape === 'star') return Array.from({ length: 10 }, (_, i) => {
    const angle = Math.PI / 2 + i * Math.PI / 5
    const radius = i % 2 ? 32 : 51
    return [Math.cos(angle) * radius * 50 / (51 * Math.sin(Math.PI * 2 / 5)), Math.sin(angle) * radius - 6]
  })
  if (shape === 'tree') return [
    [0, 46], [-26, 16], [-16, 16], [-36, -8], [-24, -8], [-50, -38],
    [-11, -38], [-11, -49], [11, -49], [11, -38], [50, -38],
    [24, -8], [36, -8], [16, 16], [26, 16]
  ]
  const outlines = {
    bell: [[-7,52],[-11,45],[-23,41],[-32,31],[-37,17],[-40,-15],[-46,-29],[-50,-36],[-49,-42],[-12,-42],[-10,-49],[0,-53],[10,-49],[12,-42],[49,-42],[50,-36],[46,-29],[40,-15],[37,17],[32,31],[23,41],[11,45],[7,52]],
    snowman: [[-11,49],[-21,43],[-27,33],[-28,23],[-25,12],[-21,6],[-35,-2],[-45,-13],[-50,-27],[-48,-39],[-38,-48],[-23,-53],[0,-55],[23,-53],[38,-48],[48,-39],[50,-27],[45,-13],[35,-2],[21,6],[25,12],[28,23],[27,33],[21,43],[11,49]],
    gift: [[-9,34],[-27,38],[-36,46],[-36,52],[-29,55],[-17,54],[0,40],[17,54],[29,55],[36,52],[36,46],[27,38],[9,34],[47,34],[50,31],[50,18],[45,18],[45,-46],[42,-50],[-42,-50],[-45,-46],[-45,18],[-50,18],[-50,31],[-47,34]],
    stocking: [[-33,49],[32,49],[35,46],[35,31],[30,31],[27,1],[28,-9],[40,-16],[48,-26],[50,-36],[47,-45],[36,-51],[20,-51],[3,-45],[-19,-34],[-30,-25],[-34,-16],[-33,31],[-37,31],[-37,46]],
    tag: [[-16,52],[16,52],[50,24],[50,-44],[44,-50],[-44,-50],[-50,-44],[-50,24]],
    diamond: [[0,54],[50,0],[0,-54],[-50,0]],
    drop: [[0,53],[12,40],[27,24],[40,8],[48,-8],[50,-22],[45,-36],[34,-47],[17,-53],[0,-55],[-17,-53],[-34,-47],[-45,-36],[-50,-22],[-48,-8],[-40,8],[-27,24],[-12,40]],
    hexagon: [[-27,47],[27,47],[50,0],[27,-47],[-27,-47],[-50,0]]
  }
  if (outlines[shape]) {
    const refined = {
      bell: [[-8,51],[-8,45],[-23,44],[-34,35],[-40,20],[-41,-8],[-44,-23],[-50,-33],[-50,-43],[-43,-46],[-11,-46],[-9,-52],[0,-55],[9,-52],[11,-46],[43,-46],[50,-43],[50,-33],[44,-23],[41,-8],[40,20],[34,35],[23,44],[8,45],[8,51]],
      snowman: [[-16,52],[16,52],[16,38],[26,38],[26,33],[20,32],[25,25],[28,16],[24,8],[20,4],[37,-4],[48,-17],[51,-31],[45,-43],[32,-51],[13,-55],[-13,-55],[-32,-51],[-45,-43],[-51,-31],[-48,-17],[-37,-4],[-20,4],[-24,8],[-28,16],[-25,25],[-20,32],[-26,33],[-26,38],[-16,38]],
      stocking: [[-47,51],[32,51],[32,30],[25,30],[24,14],[21,0],[23,-9],[35,-11],[47,-16],[53,-26],[52,-38],[45,-46],[33,-50],[17,-48],[1,-43],[-17,-36],[-31,-30],[-39,-23],[-43,-15],[-42,3],[-41,30],[-47,30]]
    }
    let points = (!legacy && refined[shape]) || outlines[shape]
    if (!legacy && ['bell', 'snowman', 'stocking', 'drop'].includes(shape)) {
      for (let pass = 0; pass < 2; pass++) {
        points = points.flatMap((point, i) => {
          const next = points[(i+1)%points.length]
          return [.22, .78].map(t => point.map((value, axis) => value + (next[axis]-value)*t))
        })
      }
    }
    const min = Math.min(...points.map(([x]) => x)), max = Math.max(...points.map(([x]) => x))
    return points.map(([x, y]) => [(x - (min + max) / 2) * 100 / (max - min), y])
  }
  return Array.from({ length: 96 }, (_, i) => {
    const t = i * Math.PI * 2 / 96
    return [50 * Math.sin(t) ** 3, 2.74 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - 2]
  })
}

export function shapeIcon(shape) {
  const points = silhouette(shape)
  const coordinates = points.map(([x, y]) => ((x + 55) / 1.1).toFixed(1) + '% ' + ((55 - y) / 1.1).toFixed(1) + '%')
  return 'polygon(' + coordinates.join(',') + ')'
}

function line(x1, y1, x2, y2, width) {
  const d = Math.hypot(x2 - x1, y2 - y1)
  const x = (y2 - y1) * width / (2 * d)
  const y = (x1 - x2) * width / (2 * d)
  return polygon([[x1+x,y1+y],[x2+x,y2+y],[x2-x,y2-y],[x1-x,y1-y]])
}

function snowflake(cx, cy, radius) {
  const rays = []
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + i * Math.PI / 3
    const point = (r, s = 0) => [cx + Math.cos(a) * r - Math.sin(a) * s, cy + Math.sin(a) * r + Math.cos(a) * s]
    rays.push(line(...point(-1.2), ...point(radius), 1.65))
    for (const side of [-1, 1]) rays.push(line(...point(radius * .55), ...point(radius * .84, radius * .25 * side), 1.4))
  }
  return clip.union(...rays)
}

function sparkle(x, y, radius) {
  return polygon([[x,y+radius],[x+radius*.23,y+radius*.23],[x+radius*.75,y],[x+radius*.23,y-radius*.23],
    [x,y-radius],[x-radius*.23,y-radius*.23],[x-radius*.75,y],[x-radius*.23,y+radius*.23]])
}

function textPolygons(font, text, y, width, size, centerX = 0) {
  if (!text) return []
  const bounds = font.getPath(text, 0, 0, size).getBoundingBox()
  const fit = Math.min(1, width / Math.max(1, bounds.x2 - bounds.x1))
  const scale = size * fit
  const offset = centerX - (bounds.x1 + bounds.x2) * fit / 2
  const baseline = -y - (bounds.y1 + bounds.y2) * fit / 2
  const glyphs = []
  font.forEachGlyph(text, offset, baseline, scale, { kerning: true }, (glyph, x, yy) => {
    let ring = []
    const rings = []
    const add = (x, y) => ring.push([x, -y])
    for (const c of glyph.getPath(x, yy, scale).commands) {
      if (c.type === 'M' || c.type === 'L') add(c.x, c.y)
      if (c.type === 'Q' || c.type === 'C') {
        const [startX, negY] = ring[ring.length - 1]
        const startY = -negY
        for (let i = 1; i <= 8; i++) {
          const t = i / 8, u = 1 - t
          if (c.type === 'Q') add(u*u*startX+2*u*t*c.x1+t*t*c.x, u*u*startY+2*u*t*c.y1+t*t*c.y)
          else add(u**3*startX+3*u*u*t*c.x1+3*u*t*t*c.x2+t**3*c.x, u**3*startY+3*u*u*t*c.y1+3*u*t*t*c.y2+t**3*c.y)
        }
      }
      if (c.type === 'Z') {
        if (ring.length >= 3) rings.push(polygon(ring))
        ring = []
      }
    }
    if (rings.length) glyphs.push(clip.xor(...rings))
  })
  return glyphs.length ? clip.union(...glyphs) : []
}

function decoration(kind, x, y, r) {
  const outline = points => polygon(points.map(([dx, dy]) => [x + dx*r, y + dy*r]))
  if (kind === 'snowflake') return snowflake(x, y, r)
  if (kind === 'sparkles') return clip.union(sparkle(x,y,r), sparkle(x-r,y-r*.1,r*.35), sparkle(x+r,y+r*.2,r*.4))
  if (kind === 'stars') return [outline(Array.from({ length: 10 }, (_, i) => {
    const angle = Math.PI / 2 + i * Math.PI / 5
    const radius = i % 2 ? .44 : 1
    return [Math.cos(angle)*radius, Math.sin(angle)*radius]
  }))]
  if (kind === 'hearts') return [outline(Array.from({ length: 40 }, (_, i) => {
    const angle = i * Math.PI / 20
    return [Math.sin(angle)**3, (13*Math.cos(angle)-5*Math.cos(2*angle)-2*Math.cos(3*angle)-Math.cos(4*angle))/17]
  }))]
  if (kind === 'fir') return [outline([[0,1],[-.52,.25],[-.32,.25],[-.75,-.35],[-.48,-.35],[-.9,-.78],[-.16,-.78],[-.16,-1],[.16,-1],[.16,-.78],[.9,-.78],[.48,-.35],[.75,-.35],[.32,.25],[.52,.25]])]
  if (kind === 'moon') return clip.difference(polygon(ellipse(x,y,r,r,40)), polygon(ellipse(x+r*.52,y+r*.27,r*.88,r*.88,40)))
  if (kind === 'bow') return [outline([[-1,.65],[-.17,.28],[.17,.28],[1,.65],[1,-.65],[.17,-.28],[-.17,-.28],[-1,-.65]])]
  if (kind === 'diamond') return [outline([[0,1],[-.65,0],[0,-1],[.65,0]])]
  if (kind === 'cross') return clip.union(line(x-r,y,x+r,y,r*.44),line(x,y-r,x,y+r,r*.44))
  if (kind === 'dot') return [polygon(ellipse(x,y,r,r,28))]
  return []
}

const layouts = {
  round: [17, -5, -22, 77, 11, 34, 31],
  star: [14, -5, -20, 63, 8, 32, 31],
  tree: [14, -16, -28, 55, 8, 33, 31],
  heart: [4, -13, -27, 62, 8, 4, 7],
  bell: [17, -7, -30, 67, 9, 38, 33],
  snowman: [23, -15, -34, 70, 9, 40, 36],
  gift: [15, -7, -30, 71, 9, 26, 23],
  stocking: [16, -5, -29, 43, 7, 39, 31],
  tag: [19, -5, -29, 78, 10, 42, 39],
  diamond: [15, -3, -23, 66, 8, 39, 34],
  drop: [12, -8, -30, 68, 8, 36, 32],
  hexagon: [19, -4, -27, 76, 10, 36, 30]
}

export function designAnchors(design) {
  const [iconY, titleY, yearY] = layouts[design.shape]
  const x = design.shape === 'stocking' ? -7 : 0
  const hasSubtitle = Boolean(design.subtitle?.trim())
  const motifY = design.hanger === 'hole' && design.shape === 'heart' ? -7 : iconY
  const anchors = {
    text: { x, y: titleY + (hasSubtitle ? 4 : 0), ...design.positions?.text },
    subtitle: { x, y: titleY - 8, ...design.positions?.subtitle },
    year: { x, y: yearY - (hasSubtitle ? 3 : 0), ...design.positions?.year },
    motif: { x, y: motifY, ...design.positions?.motif }
  }
  if (design.style === 'frame') {
    for (const key of ['text','subtitle','year']) anchors[key].y = Math.max(-34, Math.min(32, anchors[key].y))
  }
  return anchors
}

const interiorCache = new Map()

function interior(shape, points, body) {
  if (!interiorCache.has(shape)) {
    const area = points.reduce((sum, [x, y], i) => {
      const [nx, ny] = points[(i+1)%points.length]
      return sum + x*ny - y*nx
    }, 0)
    const winding = Math.sign(area)
    const normals = points.map(([x, y], i) => {
      const [nx, ny] = points[(i+1)%points.length]
      const length = Math.hypot(nx-x, ny-y)
      return [winding * (y-ny) / length, winding * (nx-x) / length]
    })
    const inset = points.map(([x,y], i) => {
      const a = normals[(i+normals.length-1)%normals.length], b = normals[i]
      const radius = 3.3 / Math.max(.55, 1 + a[0]*b[0]+a[1]*b[1])
      return [x + (a[0]+b[0])*radius, y + (a[1]+b[1])*radius]
    })
    interiorCache.set(shape, clip.intersection(body, polygon(inset)))
  }
  return interiorCache.get(shape)
}

function borderCuts(points, area, keepClear, style) {
  if (style === 'none') return []
  const segments = points.map((point, i) => Math.hypot(...point.map((v, axis) => v - points[(i+1)%points.length][axis])))
  const perimeter = segments.reduce((sum, v) => sum + v, 0)
  const count = Math.floor(perimeter / 12)
  const cuts = []
  let index = 0, distance = 0
  for (let i = 0; i < count; i++) {
    const target = (i + .5) * perimeter / count
    while (index < segments.length - 1 && distance + segments[index] < target) distance += segments[index++]
    const start = points[index], end = points[(index+1)%points.length]
    const t = (target - distance) / segments[index]
    const [x, y] = start.map((value, axis) => (value + t * (end[axis] - value)) * .84)
    const reserve = polygon(ellipse(x,y,4.4,4.4,14))
    if (clip.difference(reserve, area).length || (keepClear.length && clip.intersection(reserve, keepClear).length)) continue
    if (style === 'dots') cuts.push(polygon(ellipse(x,y,1.45,1.45,18)))
    else {
      const dx = (end[0]-start[0]) * 2.5 / segments[index]
      const dy = (end[1]-start[1]) * 2.5 / segments[index]
      cuts.push(line(x-dx,y-dy,x+dx,y+dy,1.4))
    }
  }
  return cuts
}

function connectFrame(blank, opening, details, lettering) {
  const frame = clip.difference(blank, opening)
  const rails = []
  for (const group of lettering) {
    if (!group.length) continue
    const bottom = Math.min(...group.flat(2).map(([, y]) => y))
    rails.push(line(-65, bottom + .7, 65, bottom + .7, 2.7))
  }
  const structure = clip.intersection(clip.union(frame, ...rails), blank)
  if (!details.length) return structure
  const assembled = clip.union(structure, details)
  const main = assembled.reduce((largest, component) => {
    const bounds = component[0].map(([x]) => x)
    const previous = largest[0].map(([x]) => x)
    return Math.max(...bounds)-Math.min(...bounds) > Math.max(...previous)-Math.min(...previous) ? component : largest
  }, assembled[0])
  const connectors = []
  for (const component of assembled) {
    if (component === main) continue
    const points = [], holes = []
    for (const [i, ring] of component.entries()) {
      if (i) holes.push(points.length)
      points.push(...ring.slice(0,-1))
    }
    const ids = earcut(points.flat(), holes)
    let source, largestArea = 0
    for (let i = 0; i < ids.length; i += 3) {
      const [a,b,c] = ids.slice(i,i+3).map(id => points[id])
      const area = Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))
      if (area <= largestArea) continue
      largestArea = area
      source = [(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3]
    }
    if (!source) continue
    let target, distance = Infinity
    for (const ring of main) for (let i = 0; i < ring.length-1; i++) {
      const [x,y] = ring[i], [nx,ny] = ring[i+1]
      const dx = nx-x, dy = ny-y
      const t = Math.max(0, Math.min(1, ((source[0]-x)*dx+(source[1]-y)*dy)/(dx*dx+dy*dy)))
      const point = [x+t*dx,y+t*dy]
      const d = Math.hypot(point[0]-source[0], point[1]-source[1])
      if (d < distance) { distance = d; target = point }
    }
    if (distance > 1e-7 && target) {
      const end = target.map((value, i) => value + (value-source[i]) * .8 / distance)
      connectors.push(line(...source, ...end, 1.9))
    }
  }
  return clip.intersection(clip.union(assembled, ...connectors), blank)
}

function closestJoin(from, to, best) {
  for (const a of from) for (const b of to) {
    for (let j = 0; j < b.length - 1; j++) {
      const start = b[j], end = b[j + 1]
      const dx = end[0] - start[0], dy = end[1] - start[1]
      const length = dx*dx + dy*dy
      if (!length) continue
      for (let i = 0; i < a.length - 1; i++) {
        const p = a[i], px = p[0]-start[0], py = p[1]-start[1]
        const t = Math.max(0, Math.min(1, (px*dx + py*dy) / length))
        const x = start[0]+t*dx, y = start[1]+t*dy
        const square = (p[0]-x)**2 + (p[1]-y)**2
        if (square < best.square) best = { p, q: [x,y], square }
      }
    }
  }
  return best
}

function joinFrameParts(blank, frame, details, width) {
  const components = clip.intersection(clip.union(frame, ...details), blank)
  if (components.length < 2) return components
  // Start at the rim, attaching each floating part through the shortest available join.
  const connected = new Set([0])
  const nearest = new Map()
  const joints = []
  let added = 0
  while (connected.size < components.length) {
    let next, best = { square: Infinity }
    for (let i = 1; i < components.length; i++) {
      if (connected.has(i)) continue
      const forward = closestJoin(components[i], components[added], nearest.get(i) ?? { square: Infinity })
      const choice = closestJoin(components[added], components[i], forward)
      nearest.set(i, choice)
      if (choice.square < best.square) { next = i; best = choice }
    }
    if (next === undefined) break
    const { p, q, square } = best
    const distance = Math.sqrt(square)
    if (distance > 1e-6) {
      const offset = p.map((value, i) => (q[i]-value) * .95 / distance)
      joints.push(line(...p.map((value,i) => value-offset[i]), ...q.map((value,i) => value+offset[i]), width))
    } else {
      joints.push(polygon(ellipse(...p, width*.6, width*.6, 18)))
    }
    connected.add(next)
    added = next
  }
  return clip.intersection(clip.union(components, ...joints), blank)
}

function mapPoints(group, transform) {
  const snap = value => Math.round(value * 1e6) / 1e6
  return group.map(part => part.map(ring => ring.map(point => transform(...point).map(snap))))
}

function removeTinyEdges(polygons) {
  // Intersecting the fitted lettering with the rim can leave sub-micron edges.
  const near = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]) < .00003
  return polygons.map(part => part.map(ring => {
    const points = [ring[0]]
    for (const point of ring.slice(1,-1)) {
      if (!near(point, points.at(-1))) points.push(point)
    }
    if (near(points[0], points.at(-1))) points.pop()
    return points.length >= 3 ? closed(points) : []
  }).filter(ring => ring.length)).filter(part => part.length)
}

function frameText(group, text, x, y) {
  if (!group.length) return group
  const coordinates = group.flat(2).map(([px]) => px)
  const min = Math.min(...coordinates), max = Math.max(...coordinates)
  const chord = Math.sqrt(1 - Math.min(.88, ((y+3)/46)**2))
  const edge = 47 * chord
  const center = (min+max)/2
  const usable = Math.max(10, edge - Math.min(12, Math.abs(x)*.25))
  // Span the chord with the lettering itself. Short initials sit against the nearest side.
  const short = text.replace(/\s/g, '').length < 3
  const fittedWidth = short ? Math.min((max-min)*1.7, usable*1.45) : usable*2
  const midpoint = short ? Math.sign(x || -1) * (edge-fittedWidth/2) :
    Math.max(-edge+usable, Math.min(edge-usable, x))
  return mapPoints(group, (px,py) => [midpoint+(px-center)*fittedWidth/(max-min),py])
}

function fitFrameText(group, text, x, y) {
  if (!group.length) return group
  const points = group.flat(2)
  const left = points.reduce((best, point) => point[0] < best[0] ? point : best)
  const right = points.reduce((best, point) => point[0] > best[0] ? point : best)
  const rise = Math.sqrt(1 - ((y+3)/48)**2)
  const fitHeight = py => y + (py-y) * rise
  if (text.replace(/\s/g, '').length < 3) {
    return frameText(mapPoints(group, (px,py) => [px,fitHeight(py)]), text, x, y)
  }
  const edge = py => 47.7 * Math.sqrt(1 - Math.min(.97, ((fitHeight(py)+3)/47.5)**2))
  const start = -edge(left[1]), end = edge(right[1])
  const bias = Math.max(-.19, Math.min(.19, x / 180))
  return mapPoints(group, (px, py) => {
    const t = (px-left[0])/(right[0]-left[0])
    return [start + (end-start) * (t + 4*bias*t*(1-t)), fitHeight(py)]
  })
}

function openFrameDock(type, x, y, radius, rotation = 0, hanger = 'loop') {
  if (hanger === 'hole' && y > 20 && Math.abs(x) < 12) x = Math.sign(x || 1) * 14
  const dy = y + 3
  const magnitude = Math.hypot(x,dy) || 1
  const direction = [x/magnitude, dy/magnitude]
  if (!direction[0] && !direction[1]) direction[1] = 1
  const angle = rotation * Math.PI / 180
  const cos = Math.cos(angle), sin = Math.sin(angle)
  const group = mapPoints(decoration(type,0,0,radius), (px,py) => [px*cos-py*sin,px*sin+py*cos])
  const [ux,uy] = direction
  const a = (ux/47.2)**2 + (uy/45.2)**2
  const reach = Math.min(...group.flat(2).map(([px,py]) => {
    const b = 2*(px*ux/47.2**2 + py*uy/45.2**2)
    const c = (px/47.2)**2 + (py/45.2)**2 - 1
    return (-b + Math.sqrt(b*b-4*a*c)) / (2*a)
  }))
  const point = {x: ux*reach, y: uy*reach-3}
  return { ...point, polygons: mapPoints(group, (px,py) => [px+point.x,py+point.y]) }
}

function capTriangles(points, holes) {
  // Earcut can omit intermediate vertices on a straight edge. Keep those
  // vertices on both the cap and the wall so the resulting mesh has no seams.
  const projection = points.flatMap(([x, y]) => [x - y * .17320508075, y + x * .17320508075])
  const indices = earcut(projection, holes)
  const edgeKey = (a, b) => Math.min(a, b) * points.length + Math.max(a, b)
  const rim = new Set()
  let start = 0
  for (const end of [...holes, points.length]) {
    for (let i = start; i < end; i++) rim.add(edgeKey(i, i + 1 < end ? i + 1 : start))
    start = end
  }
  const count = new Map()
  const triangles = []
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3)
    const [a,b,c] = ids.map(index => points[index])
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    if (Math.abs(area) < 1e-10) continue
    triangles.push(ids)
    for (let j = 0; j < 3; j++) {
      const key = edgeKey(ids[j], ids[(j+1)%3])
      count.set(key, (count.get(key) || 0) + 1)
    }
  }
  return triangles.flatMap(ids => {
    const corners = ids.map(index => points[index])
    const boundary = []
    for (let j = 0; j < 3; j++) {
      const k = (j + 1) % 3
      const a = corners[j], b = corners[k]
      boundary.push(a)
      const key = edgeKey(ids[j], ids[k])
      if (rim.has(key) || count.get(key) !== 1) continue
      const dx = b[0] - a[0], dy = b[1] - a[1]
      const length = dx*dx + dy*dy
      const onEdge = []
      for (const p of points) {
        const x = p[0] - a[0], y = p[1] - a[1]
        const position = (dx*x + dy*y) / length
        if (position > 1e-7 && position < 1 - 1e-7 && Math.abs(dx*y - dy*x) < 1e-8 * Math.sqrt(length)) {
          onEdge.push({ position, p })
        }
      }
      boundary.push(...onEdge.sort((a,b) => a.position - b.position).map(item => item.p))
    }
    if (boundary.length === 3) return [corners]
    const center = [0, 1].map(axis => corners.reduce((sum, p) => sum + p[axis], 0) / 3)
    return boundary.map((point, i) => [point, boundary[(i + 1) % boundary.length], center])
  })
}

function stencilCuts(cutouts, width) {
  return cutouts.flatMap(([outline, ...holes]) => {
    if (!holes.length) return [[outline]]
    const left = Math.min(...outline.map(([x]) => x)) - 1
    const bridges = holes.map(hole => {
      const middle = (Math.min(...hole.map(([, y]) => y)) + Math.max(...hole.map(([, y]) => y))) / 2
      const crossings = []
      for (let i = 0; i < hole.length - 1; i++) {
        const [ax, ay] = hole[i]
        const [bx, by] = hole[i + 1]
        if ((ay > middle) !== (by > middle)) {
          crossings.push(ax + (bx - ax) * (middle - ay) / (by - ay))
        }
      }
      const [first, second] = crossings.sort((a, b) => a - b)
      return line(left, middle, (first + second) / 2, middle, width)
    })
    return clip.difference([outline, ...holes], ...bridges)
  })
}

export function ornamentMesh(design, font, style = design.style ?? 'silhouette', part = 'whole', legacyOutline = false, legacyRoundLoop = false) {
  const { shape, text, year, motif, size, thickness } = design
  const points = silhouette(shape, legacyOutline)
  const body = polygon(points)
  const [iconY, titleY, yearY, textWidth, radius, holeY, neck] = layouts[shape]
  const collar = polygon([[-8, neck], [8, neck], [8, 51], [-8, 51]])
  const loop = polygon(ellipse(0, 52, 8, 8, 40))
  const hole = polygon(ellipse(0, 53, 4.2, 4.2, 32))
  const hanger = style === 'frame' && design.hanger === 'hole' ? 'loop' : design.hanger ?? 'loop'
  const separateCuff = style === 'silhouette' && hasSeparateCuff(design)
  const stockingSection = (low, high) => polygon([[-70,low],[70,low],[70,high],[-70,high]])
  const punch = polygon(ellipse(0, holeY, 3.6, 3.6, 32))
  let blank = hanger === 'hole' ? clip.difference(body, punch) : clip.union(body)
  if (hanger === 'loop') {
    blank = shape === 'round' && !legacyRoundLoop
      ? clip.union(body, roundHangingLoop())
      : clip.difference(clip.union(body, collar, loop), hole)
  }
  let area = interior(legacyOutline ? shape + '-original' : shape, points, body)
  if (hanger === 'hole') area = clip.difference(area, polygon(ellipse(0, holeY, 7, 7, 32)))
  if (separateCuff) area = clip.intersection(area, stockingSection(-70, 28))
  if (style === 'relief') area = polygon(points.map(([x,y]) => [x*.94, y*.94]))

  const anchors = style === 'relief' ? {
    text: { x: 0, y: titleY }, subtitle: { x: 0, y: titleY-8 },
    year: { x: 0, y: yearY }, motif: { x: 0, y: iconY }
  } : designAnchors(style === 'frame-rails' ? { ...design, style } : design)
  const lettering = (design.lettering ?? 100) / 100
  const joinedFrame = style === 'frame' || style === 'frame-docked'
  const dockedFrame = style === 'frame-docked'
  const titleSize = design.subtitle?.trim() ? 13 : joinedFrame || style === 'frame-rails' || style === 'raised' ? 22 : 16
  const details = []
  if (motif !== 'none') {
    const { x, y } = anchors.motif
    details.push(dockedFrame ? openFrameDock(motif, x, y, radius, 0, hanger).polygons :
      decoration(motif, x, y, hanger === 'hole' && shape === 'heart' ? 5 : radius))
  }
  if (shape === 'round' && style === 'relief') {
    for (const x of [-21,21]) details.push(sparkle(x, 15, 3))
    if (year) for (const x of [-15,15]) details.push(line(x-3,-22,x+3,-22,1.2))
  }
  let letteringAreas = [
    textPolygons(font, text, anchors.text.y, textWidth, titleSize * lettering, anchors.text.x),
    textPolygons(font, design.subtitle, anchors.subtitle.y, textWidth, 9 * lettering, anchors.subtitle.x),
    textPolygons(font, year, anchors.year.y, 25, 9 * lettering, anchors.year.x)
  ]
  if (joinedFrame) {
    const fit = dockedFrame ? frameText : fitFrameText
    letteringAreas = letteringAreas.map((group, i) => {
      const field = ['text','subtitle','year'][i]
      return fit(group, design[field], anchors[field].x, anchors[field].y)
    })
  }
  details.push(...letteringAreas)
  for (const object of design.objects ?? []) {
    const { type, x, y, radius, rotation = 0 } = object
    if (dockedFrame) {
      details.push(openFrameDock(type, x, y, radius, rotation, hanger).polygons)
      continue
    }
    const cutout = decoration(type, x, y, radius)
    const angle = rotation * Math.PI / 180
    const cos = Math.cos(angle), sin = Math.sin(angle)
    details.push(rotation ? cutout.map(polygon => polygon.map(ring => ring.map(([px, py]) => {
      const xx = x + (px-x)*cos - (py-y)*sin
      const yy = y + (px-x)*sin + (py-y)*cos
      return [Math.round(xx * 1e6) / 1e6, Math.round(yy * 1e6) / 1e6]
    }))) : cutout)
  }
  const visible = details.filter(group => group.length)
  const combined = !joinedFrame && visible.length ? clip.union(...visible) : []
  const border = joinedFrame ? [] : design.border === 'rim'
    ? (style === 'raised' ? [clip.difference(area, polygon(points.map(([x,y]) => [x*.86,y*.86])))] : [])
    : borderCuts(points, area, combined, design.border ?? 'none')
  const detailArea = combined.length || border.length ? clip.intersection(clip.union(combined, ...border), area) : []
  const relief = ['relief', 'raised'].includes(style) ? detailArea : []
  const cutouts = style === 'silhouette' ? stencilCuts(detailArea, 1.2 * 100 / size) : []
  let base = cutouts.length ? clip.difference(blank, cutouts) : blank
  if (style === 'frame-rails') base = connectFrame(blank, area, detailArea, letteringAreas.map(group => group.length ? clip.intersection(group, area) : []))
  if (joinedFrame) {
    base = joinFrameParts(blank, clip.difference(blank, area), visible, 1.45 * 100 / size)
    if (!dockedFrame) base = removeTinyEdges(base)
  }
  const reliefHeight = style === 'raised' ? 1.2 : .85
  if (style === 'raised' && part === 'accent') {
    base = relief
  }
  if (separateCuff && part !== 'whole') {
    base = clip.intersection(base, part === 'cuff' ? stockingSection(31, 70) : stockingSection(-70, 31))
  }
  const combinedRelief = part === 'whole' ? relief : []
  const exposed = combinedRelief.length ? clip.difference(base, combinedRelief) : base
  const scale = size / 100
  const vertices = []
  const layers = []
  function triangle(a, az, b, bz, c, cz) {
    vertices.push(a[0]*scale,a[1]*scale,az, b[0]*scale,b[1]*scale,bz, c[0]*scale,c[1]*scale,cz)
  }
  function faces(polygons) {
    return polygons.flatMap(rings => {
      const points = [], holes = []
      for (const [index, ring] of rings.entries()) {
        if (index) holes.push(points.length)
        points.push(...ring.slice(0, -1))
      }
      return capTriangles(points, holes)
    })
  }
  function caps(faces, z, reverse = false) {
    for (const [a,b,c] of faces) triangle(a,z,reverse ? c : b,z,reverse ? b : c,z)
  }
  function walls(polygons, bottom, top) {
    for (const rings of polygons) for (const ring of rings) {
      for (let i = 0; i < ring.length - 1; i++) {
        const a = ring[i], b = ring[i+1]
        triangle(a,bottom,b,bottom,b,top)
        triangle(a,bottom,b,top,a,top)
      }
    }
  }
  const baseFaces = faces(base)
  const bottom = part === 'accent' ? thickness : 0
  const top = part === 'accent' ? thickness + reliefHeight : thickness
  caps(baseFaces, bottom, true)
  layers.push(vertices.length)
  caps(exposed === base ? baseFaces : faces(exposed), top)
  layers.push(vertices.length)
  walls(base, bottom, top)
  layers.push(vertices.length)
  caps(faces(combinedRelief), thickness + reliefHeight)
  layers.push(vertices.length)
  walls(combinedRelief, thickness, thickness + reliefHeight)
  layers.push(vertices.length)
  return { vertices, layers }
}

export function binaryStl(vertices) {
  const faces = vertices.length / 9
  const data = new ArrayBuffer(84 + 50 * faces)
  const view = new DataView(data)
  new Uint8Array(data).set(new TextEncoder().encode('Print a Bauble | units: millimetres'))
  view.setUint32(80, faces, true)
  for (let i = 0; i < faces; i++) {
    const [ax,ay,az,bx,by,bz,cx,cy,cz] = vertices.slice(i*9, i*9+9)
    const ux = bx-ax, uy = by-ay, uz = bz-az
    const vx = cx-ax, vy = cy-ay, vz = cz-az
    const normal = [uy*vz-uz*vy, uz*vx-ux*vz, ux*vy-uy*vx]
    const length = Math.hypot(...normal) || 1
    const fields = [...normal.map(n => n / length), ax,ay,az,bx,by,bz,cx,cy,cz]
    fields.forEach((number, j) => view.setFloat32(84 + i*50 + j*4, number, true))
  }
  return new Uint8Array(data)
}
