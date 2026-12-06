<script setup>
import opentype from 'opentype.js'
import { designAnchors, ornamentMesh } from '~~/shared/mesh.mjs'
import { hasSeparateCuff, ornamentFont } from '~~/shared/ornament.mjs'

const props = defineProps({ design: Object, color: String, cuffColor: String, accentColor: String, arranging: Boolean, targets: Array, selected: String })
const emit = defineEmits(['select', 'move'])
const canvas = useTemplateRef('ornamentCanvas')
const ready = ref(false)
const failed = ref(false)
const angle = ref('front')
let context, observer, model, drag
const fonts = new Map()
let renderRevision = 0
let width = 0, height = 0, zoomLevel = 1
let yaw = -.12, pitch = .10
let disposed = false

function setView(view) {
  angle.value = view
  yaw = view === 'front' ? -.12 : .83
  pitch = view === 'front' ? .10 : -.23
  draw()
}

function zoom(direction) {
  zoomLevel = Math.min(1.65, Math.max(.65, zoomLevel + direction * .16))
  draw()
}

function reset() {
  zoomLevel = 1
  setView('front')
}

function pixelsPerUnit() {
  return Math.min(width / 120, (height - 36) / 116) * zoomLevel
}

function resize() {
  width = canvas.value.clientWidth
  height = canvas.value.clientHeight
  const density = Math.min(devicePixelRatio, 2)
  canvas.value.width = Math.round(width * density)
  canvas.value.height = Math.round(height * density)
  context.setTransform(density, 0, 0, density, 0, 0)
  draw()
}

function draw() {
  if (!context || !model || !width || !height) return
  context.clearRect(0, 0, width, height)

  const cy = props.arranging ? 1 : Math.cos(yaw), sy = props.arranging ? 0 : Math.sin(yaw)
  const cp = props.arranging ? 1 : Math.cos(pitch), sp = props.arranging ? 0 : Math.sin(pitch)
  const scale = pixelsPerUnit()
  const batches = new Map()
  const colors = [props.color, props.cuffColor, props.accentColor].map(color => (color || props.color).slice(1).match(/../g)
    .map(value => parseInt(value, 16)))
  for (const [{ vertices, layers }, material] of model) {
    function project(offset) {
      const x = vertices[offset], y = vertices[offset + 1] - 3, z = vertices[offset + 2]
      const depth = z * cy - x * sy
      return [x*cy + z*sy, y*cp - depth*sp, y*sp + depth*cp]
    }

    for (let i = 0; i < vertices.length; i += 9) {
      const [a,b,c] = [project(i), project(i+3), project(i+6)]
      const u = b.map((value,j) => value - a[j])
      const v = c.map((value,j) => value - a[j])
      const nx = u[1]*v[2] - u[2]*v[1]
      const ny = u[2]*v[0] - u[0]*v[2]
      const nz = u[0]*v[1] - u[1]*v[0]
      if (nz <= 0) continue
      const layer = layers.findIndex(end => i < end)
      // Fill side walls first, followed by the facing flat surface at each height.
      const priority = [1, 1, 0, 3, 2][layer]
      const light = Math.max(0, (-.34*nx + .46*ny + .82*nz) / Math.hypot(nx, ny, nz))
      const shade = Math.round((.52 + .62 * light) * 16)
      const surface = priority >= 2 ? 2 : material
      const key = priority * 100 + surface * 25 + shade
      if (!batches.has(key)) batches.set(key, { priority, shade, material: surface, path: new Path2D() })
      const path = batches.get(key).path
      path.moveTo(width/2+a[0]*scale, (height-24)/2-a[1]*scale)
      path.lineTo(width/2+b[0]*scale, (height-24)/2-b[1]*scale)
      path.lineTo(width/2+c[0]*scale, (height-24)/2-c[1]*scale)
      path.closePath()
    }
    }

  if (cy*cp < 0) {
    // From behind, the solid base covers the raised lettering.
    for (const [key, batch] of batches) if (batch.priority > 1) batches.delete(key)
  }
  for (const { shade, material, path } of [...batches.values()].sort((a,b) => a.priority-b.priority || a.shade-b.shade)) {
    context.fillStyle = 'rgb(' + colors[material].map(channel => Math.min(255, Math.round(channel * shade / 16))).join(',') + ')'
    context.fill(path)
  }
  if (props.arranging) for (const target of props.targets) {
    const [x, y] = handleCenter(target)
    const active = target.id === props.selected
    context.beginPath()
    context.arc(x, y, active ? 10 : 7, 0, Math.PI * 2)
    context.fillStyle = active ? '#f4db9b' : '#173b2c'
    context.strokeStyle = '#f4db9b'
    context.lineWidth = 2
    context.fill()
    context.stroke()
    context.strokeStyle = active ? '#173b2c' : '#f4db9b'
    context.beginPath()
    context.moveTo(x-3,y); context.lineTo(x+3,y)
    context.moveTo(x,y-3); context.lineTo(x,y+3)
    context.stroke()
  }
}

function handleCenter(target) {
  const scale = pixelsPerUnit() * props.design.size / 100
  return [width/2 + target.x * scale, (height-24)/2 - target.y * scale + 3 * pixelsPerUnit()]
}

function loadFont(name) {
  if (!fonts.has(name)) {
    fonts.set(name, fetch('/fonts/' + name).then(async response => {
      if (!response.ok) throw new Error('Font unavailable')
      return opentype.parse(await response.arrayBuffer())
    }).catch(error => {
      fonts.delete(name)
      throw error
    }))
  }
  return fonts.get(name)
}

async function renderDesign() {
  if (!context) return
  const revision = ++renderRevision
  const filename = ornamentFont(props.design)
  try {
    const font = await loadFont(filename)
    if (disposed || revision !== renderRevision) return
    const design = { ...props.design, text: props.design.text.trim(), year: props.design.year.replace(/\D/g, '') }
    model = hasSeparateCuff(design)
      ? [[ornamentMesh(design, font, 'silhouette', 'body'), 0], [ornamentMesh(design, font, 'silhouette', 'cuff'), 1]]
      : [[ornamentMesh(design, font), 0]]
    draw()
    failed.value = false
    ready.value = true
  } catch (error) {
    if (disposed || revision !== renderRevision) return
    console.error('Could not render the ornament preview', error)
    context.clearRect(0, 0, width, height)
    model = undefined
    ready.value = false
    failed.value = true
  }
}

function begin(event) {
  if (!ready.value || !event.isPrimary || event.button !== 0) return
  drag = { x: event.clientX, y: event.clientY }
  if (props.arranging) {
    const rect = canvas.value.getBoundingClientRect()
    const near = props.targets.map(target => {
      const [x, y] = handleCenter(target)
      return { target, distance: Math.hypot(event.clientX - rect.left - x, event.clientY - rect.top - y) }
    }).sort((a, b) => a.distance - b.distance)[0]
    if (!near || near.distance > 20) {
      drag = undefined
      return
    }
    drag.target = near.target
    emit('select', near.target.id)
  }
  canvas.value.setPointerCapture(event.pointerId)
}

function move(event) {
  if (!drag || !event.isPrimary) return
  if (drag.target) {
    const scale = pixelsPerUnit() * props.design.size / 100
    emit('move', drag.target.id, drag.target.x + (event.clientX - drag.x) / scale,
      drag.target.y - (event.clientY - drag.y) / scale)
    return
  }
  yaw += (event.clientX - drag.x) * .011
  pitch = Math.max(-1.4, Math.min(1.4, pitch + (event.clientY - drag.y) * .011))
  drag = { x: event.clientX, y: event.clientY }
  angle.value = 'custom'
  draw()
}

watch(() => props.design, renderDesign, { deep: true })
watch(() => [props.color, props.cuffColor, props.accentColor, props.arranging, props.selected, props.targets], draw)
watch(canvas, element => {
  if (!element || observer) return
  try {
    context = element.getContext('2d')
    if (!context) throw new Error('Canvas rendering is unavailable')
    observer = new ResizeObserver(resize)
    observer.observe(element)
    resize()
    renderDesign()
  } catch (error) {
    console.error("Could not initialise the ornament preview", error)
    if (!disposed) failed.value = true
  }
}, { flush: 'post' })
onBeforeUnmount(() => {
  disposed = true
  observer?.disconnect()
})
</script>

<template>
  <div class="viewer">
    <div class="mesh-host" :class="{ arranging }" role="img" :aria-label="'3D preview of ' + (design.text || 'your ornament')">
      <canvas ref="ornamentCanvas" @pointerdown="begin" @pointermove="move" @lostpointercapture="drag = undefined"></canvas>
    </div>
    <div v-if="!ready" class="fallback">
      <div class="fallback-ornament" :style="{ backgroundColor: color }">
        <span>{{ design.text }}</span><small>{{ design.year }}</small>
      </div>
      <small v-if="failed">3D preview is unavailable on this device.</small>
    </div>
    <div v-if="ready" class="viewer-toolbar">
      <div v-if="!arranging" class="view-options" aria-label="Preview angle">
        <button type="button" :aria-pressed="angle === 'front'" @click="setView('front')">Front</button>
        <button type="button" :aria-pressed="angle === 'angled'" @click="setView('angled')">Angled</button>
      </div>
      <div v-else class="arrange-hint">Drag a handle to move it</div>
      <div class="zoom-options">
        <button type="button" aria-label="Zoom out" @click="zoom(-1)">−</button>
        <button type="button" aria-label="Zoom in" @click="zoom(1)">+</button>
        <button type="button" aria-label="Reset view" @click="reset">↺</button>
      </div>
    </div>
  </div>
</template>
