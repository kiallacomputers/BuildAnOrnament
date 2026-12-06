import { hasSeparateCuff } from '~~/shared/ornament.mjs'

export default defineEventHandler(async (event) => {
  const { design, style, legacyOutline } = await requirePaidDesign(event)
  const hasDetails = Boolean(design.text || design.subtitle || design.year || design.motif !== 'none' ||
    design.border !== 'none' || design.objects.length)
  return { name: design.text || 'Custom ornament', separateCuff: !legacyOutline && hasSeparateCuff(design),
    raisedParts: style === 'raised' && hasDetails, baseHeight: design.thickness }
})
