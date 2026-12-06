export default defineEventHandler(async (event) => {
  const { design } = await requirePaidDesign(event)
  return { name: design.text || 'Custom ornament' }
})
