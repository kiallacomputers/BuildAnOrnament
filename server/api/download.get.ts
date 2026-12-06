import opentype from 'opentype.js'
import { ornamentMesh, binaryStl } from '~~/shared/mesh.mjs'
import { hasSeparateCuff } from '~~/shared/ornament.mjs'

let fontPromise: Promise<ReturnType<typeof opentype.parse>> | undefined

export default defineEventHandler(async (event) => {
  const { design, style, legacyOutline } = await requirePaidDesign(event)
  const part = getQuery(event).part ?? 'whole'
  if (part !== 'whole' && (!(part === 'body' || part === 'cuff') || !hasSeparateCuff(design) || legacyOutline)) {
    throw createError({ statusCode: 404, statusMessage: 'This ornament part is unavailable.' })
  }
  fontPromise ??= useStorage('assets:fonts').getItemRaw('playfair-latin.woff').then((data) => {
    if (!data) throw new Error('The ornament font is missing.')
    return opentype.parse(Uint8Array.from(data as Uint8Array).buffer)
  }).catch((error) => {
    fontPromise = undefined
    throw error
  })
  const mesh = ornamentMesh(design, await fontPromise, style, part, legacyOutline)
  const slug = design.text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  setHeader(event, 'Content-Type', 'model/stl')
  const suffix = part === 'whole' ? '' : '-' + part
  setHeader(event, 'Content-Disposition', 'attachment; filename="' + (slug || design.shape) + '-ornament' + suffix + '.stl"')
  return Buffer.from(binaryStl(mesh.vertices))
})
