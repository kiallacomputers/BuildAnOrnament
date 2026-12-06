<script setup>
import { borders, colors, defaults, frameFontGroups, hangers, hasSeparateCuff, motifs, objectTypes, presets, price, shapes, styles, validateDesign } from '~~/shared/ornament.mjs'
import { designAnchors, shapeIcon } from '~~/shared/mesh.mjs'

const route = useRoute()
const design = reactive({ ...defaults })
const shapeIcons = Object.fromEntries(shapes.map(shape => [shape.id, shapeIcon(shape.id)]))
const color = computed(() => colors.find(item => item.id === design.color)?.value || colors[0].value)
const cuffColor = computed(() => colors.find(item => item.id === design.cuffColor)?.value)
const accentColor = computed(() => colors.find(item => item.id === design.accentColor)?.value)
const busy = ref(false)
const error = ref('')
const arranging = ref(false)
const selected = ref('')
const nextObject = ref('stars')
const designTargets = computed(() => {
  const anchors = designAnchors(design)
  const fields = [
    { id: 'text', name: 'Main text', enabled: design.text.trim() },
    { id: 'subtitle', name: 'Second line', enabled: design.subtitle.trim() },
    { id: 'year', name: 'Year', enabled: design.year },
    { id: 'motif', name: 'Main decoration', enabled: design.motif !== 'none' }
  ]
  const main = fields.filter(item => item.enabled).map(item => ({ ...item, ...anchors[item.id] }))
  return main.concat(design.objects.map((item, i) => ({
    ...item, id: 'object-' + i,
    name: objectTypes.find(type => type.id === item.type)?.name + ' ' + (i + 1)
  })))
})
const currentTarget = computed(() => designTargets.value.find(item => item.id === selected.value))
watch(designTargets, (items) => {
  if (arranging.value && !items.some(item => item.id === selected.value)) selected.value = items[0]?.id || ''
})
watch(() => [design.style, design.hanger], () => {
  if (design.style === 'frame' && design.hanger === 'hole') design.hanger = 'loop'
})
const cancelled = ref(route.query.checkout === 'cancelled')
let canSave = false
const storageKey = 'evergreen-design-v1'

onMounted(() => {
  try {
    const saved = validateDesign(JSON.parse(localStorage.getItem(storageKey) || 'null'))
    if (saved) Object.assign(design, saved)
  } catch {}
  canSave = true
})

watch(design, () => {
  if (!canSave) return
  try { localStorage.setItem(storageKey, JSON.stringify(design)) } catch {}
})

function reset() {
  Object.assign(design, defaults)
  arranging.value = false
  selected.value = ''
  error.value = ''
  cancelled.value = false
}

function applyPreset(preset) {
  Object.assign(design, { style: defaults.style, border: defaults.border, hanger: defaults.hanger,
    cuffColor: defaults.cuffColor, accentColor: defaults.accentColor, positions: {}, ...preset.design })
  selected.value = ''
}

function toggleArrange() {
  arranging.value = !arranging.value
  if (arranging.value && !currentTarget.value) selected.value = designTargets.value[0]?.id || ''
}

function selectTarget(id) {
  selected.value = id
  arranging.value = true
}

function addObject() {
  if (design.objects.length >= 8) return
  const dropPoints = [[-21,8],[20,7],[-15,-17],[16,-17],[-14,21],[15,21],[-13,-28],[13,-28]]
  const [x, y] = dropPoints[design.objects.length]
  const index = design.objects.length
  design.objects = [...design.objects, { type: nextObject.value, x, y, radius: 5, rotation: 0 }]
  selectTarget('object-' + index)
}

function editTarget(id, x, y) {
  const limit = value => Math.max(-48, Math.min(48, Math.round(value)))
  const target = designTargets.value.find(item => item.id === id)
  const isDecoration = id === 'motif' || id.startsWith('object-')
  if (design.shape === 'round' && isDecoration) {
    const distance = Math.max(1, Math.hypot(x / 46, (y + 3) / 44))
    x /= distance
    y = (y + 3) / distance - 3
  }
  if (design.style === 'frame' && !isDecoration) y = Math.max(-34, Math.min(32, y))
  const point = { x: limit(x), y: limit(y) }
  if (!target || (target.x === point.x && target.y === point.y)) return
  if (id.startsWith('object-')) {
    design.objects = design.objects.map((item, i) => id === 'object-' + i ? { ...item, ...point } : item)
  } else {
    design.positions = { ...design.positions, [id]: point }
  }
}

function nudge(x, y) {
  if (currentTarget.value) editTarget(selected.value, currentTarget.value.x + x, currentTarget.value.y + y)
}

function updateObject(changes) {
  design.objects = design.objects.map((item, i) => selected.value === 'object-' + i ? { ...item, ...changes } : item)
}

function duplicateObject() {
  if (!currentTarget.value?.radius || design.objects.length >= 8) return
  const source = design.objects[Number(selected.value.slice('object-'.length))]
  const { type, x, y, radius, rotation } = source
  const index = design.objects.length
  design.objects = [...design.objects, { type, x: x < 36 ? x + 10 : x - 10, y, radius, rotation }]
  selectTarget('object-' + index)
}

function removeObject(id) {
  const index = design.objects.findIndex((_, i) => id === 'object-' + i)
  if (index < 0) return
  const activeIndex = design.objects.findIndex((_, i) => selected.value === 'object-' + i)
  design.objects = design.objects.filter((_, i) => i !== index)
  if (selected.value === id) {
    const nextIndex = Math.min(index, design.objects.length - 1)
    selected.value = nextIndex >= 0 ? 'object-' + nextIndex : designTargets.value[0]?.id || ''
  } else if (activeIndex > index) {
    selected.value = 'object-' + (activeIndex - 1)
  }
}

async function checkout() {
  const valid = validateDesign(design)
  if (!valid) {
    error.value = 'Use up to 20 Latin letters, numbers or common punctuation and up to four digits for the year.'
    return
  }
  error.value = ''
  cancelled.value = false
  busy.value = true
  try {
    const session = await $fetch('/api/checkout', { method: 'POST', body: valid })
    await navigateTo(session.url, { external: true })
  } catch (failure) {
    error.value = failure.data?.statusMessage || 'Checkout could not start. Please try again.'
    busy.value = false
  }
}
</script>

<template>
  <StudioHeader />
  <main class="shell">
    <section class="intro" aria-labelledby="studio-title">
      <div class="eyebrow"><span aria-hidden="true">✳</span> THE CHRISTMAS WORKSHOP</div>
      <h1 id="studio-title">Make it <em>merry.</em></h1>
      <p>Design an open-frame, raised-detail or stencil ornament, then download the STL to 3D print at home.</p>
    </section>

    <section class="preset-strip" aria-label="Design presets">
      <span>Start with a design</span>
      <div class="preset-options">
        <button v-for="preset in presets" :key="preset.name" type="button" @click="applyPreset(preset)">
          <span aria-hidden="true">{{ preset.icon }}</span>{{ preset.name }}
        </button>
      </div>
    </section>

    <div class="studio-grid">
      <section class="preview-card" aria-labelledby="preview-title">
        <div class="panel-header">
          <div><h2 id="preview-title">Your ornament</h2><p>{{ arranging ? 'Drag to move lettering and decorations' : 'Drag to rotate the 3D model' }}</p></div>
          <button class="arrange-button" type="button" :aria-pressed="arranging" @click="toggleArrange">{{ arranging ? 'Done arranging' : 'Arrange' }}</button>
        </div>
        <div class="stage">
          <span class="stage-spark spark-one" aria-hidden="true">✦</span>
          <span class="stage-spark spark-two" aria-hidden="true">✧</span>
          <span class="stage-spark spark-three" aria-hidden="true">✧</span>
          <span class="stage-spark spark-four" aria-hidden="true">✦</span>
          <ClientOnly>
            <OrnamentPreview :design="design" :color="color" :cuff-color="cuffColor" :accent-color="accentColor" :arranging="arranging" :selected="selected"
              :targets="designTargets" @select="selectTarget" @move="editTarget" />
            <template #fallback><div class="viewer"><div class="fallback"><div class="fallback-ornament"><span>{{ design.text }}</span><small>{{ design.year }}</small></div></div></div></template>
          </ClientOnly>
        </div>
        <div class="preview-footer">
          <span><span class="measure-icon" aria-hidden="true">↔</span> {{ design.size }} mm wide</span>
          <span><span class="measure-icon" aria-hidden="true">◇</span> {{ design.thickness }} mm thick</span>
          <span class="file-pill">STL</span>
        </div>
        <div v-if="arranging && designTargets.length" class="position-panel">
          <label><span>Selected item</span><select :value="selected" @change="selectTarget($event.target.value)">
            <option v-for="item in designTargets" :key="item.id" :value="item.id">{{ item.name }}</option>
          </select></label>
          <div class="nudge" aria-label="Move selected item">
            <button type="button" aria-label="Move left" @click="nudge(-2,0)">←</button>
            <button type="button" aria-label="Move up" @click="nudge(0,2)">↑</button>
            <button type="button" aria-label="Move down" @click="nudge(0,-2)">↓</button>
            <button type="button" aria-label="Move right" @click="nudge(2,0)">→</button>
          </div>
          <label v-if="currentTarget?.radius" class="object-size"><span>Object size</span>
            <input type="range" min="3" max="15" :value="currentTarget.radius" @input="updateObject({ radius: Number($event.target.value) })">
          </label>
          <button v-if="currentTarget?.radius" class="secondary" type="button"
            @click="updateObject({ rotation: ((currentTarget.rotation || 0) + 45) % 360 })">Rotate 45°</button>
          <button v-if="currentTarget?.radius" class="secondary" type="button" :disabled="design.objects.length >= 8" @click="duplicateObject">Duplicate</button>
          <button v-if="currentTarget?.radius" class="delete-object" type="button" @click="removeObject(selected)">Delete object</button>
        </div>
      </section>

      <section class="settings-card" aria-labelledby="customise-title">
        <div class="panel-header settings-header">
          <div><h2 id="customise-title">Customise</h2><p>Make it yours, down to the detail.</p></div>
          <button class="reset" type="button" @click="reset"><span aria-hidden="true">↺</span> Reset</button>
        </div>
        <form @submit.prevent="checkout">
          <div class="settings-body">
            <fieldset>
              <legend>Ornament style</legend>
              <div class="style-options">
                <label v-for="item in styles" :key="item.id" class="choice style-choice">
                  <input v-model="design.style" type="radio" name="style" :value="item.id"
                    @change="item.id !== 'silhouette' && (design.shape = 'round')">
                  {{ item.name }}<small>{{ item.description }}</small>
                </label>
              </div>
            </fieldset>
            <fieldset>
              <legend>Shape</legend>
              <div class="shape-options">
                <label v-for="shape in shapes.filter(item => design.style === 'silhouette' || item.id === 'round')" :key="shape.id" class="choice shape-choice">
                  <input v-model="design.shape" type="radio" name="shape" :value="shape.id">
                  <span class="shape-icon" :style="{ clipPath: shapeIcons[shape.id] }" aria-hidden="true"></span>
                  {{ shape.name }}
                </label>
              </div>
            </fieldset>

            <div class="text-inputs">
              <label class="field"><span>Personalised text</span><input v-model="design.text" type="text" maxlength="20" placeholder="Your name" autocomplete="off"></label>
              <label class="field year-field"><span>Year</span><input v-model="design.year" type="text" inputmode="numeric" pattern="[0-9]{0,4}" maxlength="4" placeholder="2026" autocomplete="off"></label>
            </div>
            <label v-if="design.style === 'frame'" class="field">
              <span>Connected lettering font</span>
              <select v-model="design.frameFont">
                <optgroup v-for="(fonts, group) in frameFontGroups" :key="group" :label="group">
                  <option v-for="font in fonts" :key="font.id" :value="font.id">{{ font.name }}</option>
                </optgroup>
              </select>
            </label>
            <label class="field"><span>Second line <small class="legend-note">· Optional</small></span><input v-model="design.subtitle" type="text" maxlength="20" placeholder="Add a short message" autocomplete="off"></label>

            <fieldset>
              <legend>Decoration</legend>
              <div class="motif-options">
                <label v-for="motif in motifs" :key="motif.id" class="choice motif-choice">
                  <input v-model="design.motif" type="radio" name="motif" :value="motif.id">
                  <span class="motif-icon" aria-hidden="true">{{ motif.icon }}</span>{{ motif.name }}
                </label>
              </div>
            </fieldset>

            <fieldset>
              <legend>Add objects <span class="legend-note">· {{ design.objects.length }}/8</span></legend>
              <div class="add-object">
                <select v-model="nextObject" aria-label="Object type">
                  <option v-for="item in objectTypes" :key="item.id" :value="item.id">{{ item.name }}</option>
                </select>
                <button type="button" class="secondary" :disabled="design.objects.length >= 8" @click="addObject">Add object</button>
              </div>
              <div v-if="design.objects.length" class="object-list">
                <div v-for="item in designTargets.filter(target => target.radius)" :key="item.id" class="object-chip">
                  <button type="button" :aria-pressed="selected === item.id && arranging" @click="selectTarget(item.id)">{{ item.name }}</button>
                  <button type="button" class="delete-object" :aria-label="'Delete ' + item.name"
                    :title="'Delete ' + item.name" @click="removeObject(item.id)">×</button>
                </div>
              </div>
            </fieldset>

            <div class="option-selects">
              <label class="field"><span>Border</span><select v-model="design.border">
                <option v-for="item in borders.filter(item => item.id !== 'rim' || design.style === 'raised' || design.border === 'rim')" :key="item.id" :value="item.id"
                  :disabled="item.id === 'rim' && design.style !== 'raised'">{{ item.name }}</option>
              </select></label>
              <label class="field"><span>Hanger</span><select v-model="design.hanger">
                <option v-for="item in hangers.filter(option => design.style !== 'frame' || option.id !== 'hole')" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select></label>
            </div>

            <fieldset>
              <legend>{{ design.shape === 'stocking' ? 'Stocking body colour' : 'Preview colour' }} <span class="legend-note">· {{ colors.find(item => item.id === design.color)?.name }}</span></legend>
              <div class="swatches">
                <label v-for="item in colors" :key="item.id" :title="item.name" class="swatch" :style="{ '--swatch': item.value }">
                  <input v-model="design.color" type="radio" name="color" :value="item.id" :aria-label="item.name">
                </label>
              </div>
            </fieldset>
            <label v-if="design.shape === 'stocking' && design.style === 'silhouette'" class="field">
              <span>Stocking cuff colour</span>
              <select v-model="design.cuffColor">
                <option value="none">Same as body</option>
                <option v-for="item in colors" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
            </label>
            <label v-if="design.style === 'raised'" class="field">
              <span>Raised detail colour</span>
              <select v-model="design.accentColor">
                <option v-for="item in colors" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
            </label>

            <div class="ranges">
              <label class="field"><span>Width <output>{{ design.size }} mm</output></span><input v-model.number="design.size" aria-label="Width" type="range" min="60" max="100" :aria-valuetext="design.size + ' millimetres'"></label>
              <label class="field"><span>Thickness <output>{{ design.thickness }} mm</output></span><input v-model.number="design.thickness" aria-label="Thickness" type="range" min="2" max="5" :aria-valuetext="design.thickness + ' millimetres'"></label>
            </div>
            <label class="field lettering-range"><span>Letter size <output>{{ design.lettering }}%</output></span><input v-model.number="design.lettering" aria-label="Letter size" type="range" min="70" max="110" step="5"></label>
          </div>

          <div class="purchase">
            <div class="price-row"><div><strong>Digital STL download</strong><small>{{ hasSeparateCuff(design) ? 'Whole stocking and two aligned part files' : 'One-time payment per design' }}</small></div><strong class="price">{{ price.label }}</strong></div>
            <p v-if="cancelled" class="notice" role="status">Checkout cancelled. Your design is still here.</p>
            <p v-if="error" class="notice error" role="alert">{{ error }}</p>
            <button type="submit" class="primary" :disabled="busy"><span aria-hidden="true">⇩</span>{{ busy ? 'Opening checkout…' : 'Pay & download STL' }}</button>
            <p class="checkout-note">Secure checkout with Stripe</p>
          </div>
        </form>
      </section>
    </div>

    <section id="how-it-works" class="how">
      <h2>From screen to tree</h2>
      <div class="how-steps">
        <article><span aria-hidden="true">✎</span><div><h3>Design</h3><p>Choose a shape and add your own details.</p></div></article>
        <article><span aria-hidden="true">⇩</span><div><h3>Download</h3><p>Pay once and save your personalised STL.</p></div></article>
        <article><span aria-hidden="true">✦</span><div><h3>Print & hang</h3><p>Open the file in your slicer and print it flat.</p></div></article>
      </div>
    </section>
  </main>
  <footer class="site-footer"><span>Print a Bauble</span><span>Designed for 3D printing</span></footer>
</template>
