import opentype from 'opentype.js'
import { ornamentMesh, binaryStl } from '~~/shared/mesh.mjs'

let fontPromise: Promise<ReturnType<typeof opentype.parse>> | undefined

export default defineEventHandler(async (event) => {
  const { design, style } = await requirePaidDesign(event)
  fontPromise ??= useStorage('assets:fonts').getItemRaw('playfair-latin.woff').then((data) => {
    if (!data) throw new Error('The ornament font is missing.')
    return opentype.parse(Uint8Array.from(data as Uint8Array).buffer)
  }).catch((error) => {
    fontPromise = undefined
    throw error
  })
  const mesh = ornamentMesh(design, await fontPromise, style)
  const slug = design.text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  setHeader(event, 'Content-Type', 'model/stl')
  setHeader(event, 'Content-Disposition', 'attachment; filename="' + (slug || design.shape) + '-ornament.stl"')
  return Buffer.from(binaryStl(mesh.vertices))
})
