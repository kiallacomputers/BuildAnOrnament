import { validateDesign } from '~~/shared/ornament.mjs'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  const design = validateDesign(await readBody(event))
  if (!design) throw createError({ statusCode: 400, statusMessage: 'Check the ornament details and try again.' })
  return startCheckout(event, design)
})