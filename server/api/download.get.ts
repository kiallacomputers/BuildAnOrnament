import opentype from 'opentype.js'
import { ornamentMesh, binaryStl } from '~~/shared/mesh.mjs'
import { hasSeparateCuff, ornamentFont } from '~~/shared/ornament.mjs'

const fonts = new Map<string, Promise<ReturnType<typeof opentype.parse>>>()

export default defineEventHandler(async (event) => {
  const { design, style, legacyOutline, legacyRoundLoop } = await requirePaidDesign(event)
  const part = getQuery(event).part ?? 'whole'
  const stockingPart = (part === 'body' || part === 'cuff') && hasSeparateCuff(design) && !legacyOutline
  const raisedPart = (part === 'base' || part === 'accent') && style === 'raised'
  if (part !== 'whole' && !stockingPart && !raisedPart) {
    throw createError({ statusCode: 404, statusMessage: 'This ornament part is unavailable.' })
  }
  const filename = ornamentFont(design, style)
  if (!fonts.has(filename)) fonts.set(filename, useStorage('assets:fonts').getItemRaw(filename).then((data) => {
    if (!data) throw new Error('The ornament font is missing.')
    return opentype.parse(Uint8Array.from(data as Uint8Array).buffer)
  }).catch((error) => {
    fonts.delete(filename)
    throw error
  }))
  const mesh = ornamentMesh(design, await fonts.get(filename), style, part, legacyOutline, legacyRoundLoop)
  if (!mesh.vertices.length) throw createError({ statusCode: 404, statusMessage: 'This ornament part has no geometry.' })
  const slug = design.text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  setHeader(event, 'Content-Type', 'model/stl')
  const suffix = part === 'whole' ? '' : '-' + part
  setHeader(event, 'Content-Disposition', 'attachment; filename="' + (slug || design.shape) + '-ornament' + suffix + '.stl"')
  return Buffer.from(binaryStl(mesh.vertices))
})
