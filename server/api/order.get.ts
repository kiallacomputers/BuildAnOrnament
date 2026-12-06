import { hasSeparateCuff } from '~~/shared/ornament.mjs'

export default defineEventHandler(async (event) => {
  const { design, legacyOutline } = await requirePaidDesign(event)
  return { name: design.text || 'Custom ornament', separateCuff: !legacyOutline && hasSeparateCuff(design) }
})
