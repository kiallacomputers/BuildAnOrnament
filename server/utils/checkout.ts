import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'
import { price, validateDesign } from '~~/shared/ornament.mjs'

const hash = (value: string) => createHash('sha256').update(value).digest('hex')
const cookieName = (id: string) => 'ornament_' + id
const currentProduct = 'evergreen-ornament-v7'
const originalPrice = { amount: 499, currency: 'usd' }
const products = new Map([
  ['evergreen-ornament-v1', originalPrice],
  ['evergreen-ornament-v2', originalPrice],
  ['evergreen-ornament-v3', price],
  ['evergreen-ornament-v4', price],
  ['evergreen-ornament-v5', price],
  ['evergreen-ornament-v6', price],
  [currentProduct, price]
])

interface CheckoutSession {
  id: string
  url?: string
  mode: string
  status: string
  payment_status: string
  amount_total: number
  currency: string
  metadata?: Record<string, string>
}

async function stripe(event: H3Event, path: string, body?: URLSearchParams) {
  const { stripeSecretKey } = useRuntimeConfig(event)
  if (!stripeSecretKey) {
    throw createError({ statusCode: 503, statusMessage: 'Stripe checkout is not configured yet.' })
  }
  try {
    return await $fetch<CheckoutSession>('https://api.stripe.com/v1/checkout/sessions' + path, {
      method: body ? 'POST' : 'GET',
      body: body?.toString(),
      headers: {
        Authorization: 'Bearer ' + stripeSecretKey,
        'Stripe-Version': '2024-11-20.acacia',
        ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {})
      },
      retry: 0,
      timeout: 12000
    })
  } catch (error) {
    const response = (error as { response?: { status?: number, headers?: Headers } }).response
    // Keep request payloads, customer details and credentials out of logs.
    console.error('Stripe Checkout API request failed', {
      status: response?.status,
      requestId: response?.headers?.get('request-id') ?? undefined
    })
    if (response?.status === 401 || response?.status === 403) {
      throw createError({ statusCode: 503, statusMessage: 'Stripe checkout credentials are invalid or lack access.' })
    }
    throw createError({ statusCode: 502, statusMessage: 'Stripe is unavailable. Please try again.' })
  }
}

function storefrontOrigin(setting: string) {
  try {
    const value = setting.trim().replace(/^(['"])(.*)\1$/, '$2')
    if (!value) throw new Error('Missing storefront URL')
    const url = new URL(value.includes('://') ? value : 'https://' + value)
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
        url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      throw new Error('Invalid storefront URL')
    }
    return url.origin
  } catch {
    console.error('Checkout requires NUXT_SITE_URL to contain the public storefront origin.')
    throw createError({ statusCode: 503, statusMessage: 'Checkout needs a valid storefront URL.' })
  }
}

export async function startCheckout(event: H3Event, design: NonNullable<ReturnType<typeof validateDesign>>) {
  const { siteUrl } = useRuntimeConfig(event)
  const origin = storefrontOrigin(siteUrl)
  const incomingOrigin = getHeader(event, 'origin')
  if (incomingOrigin && incomingOrigin !== origin) {
    throw createError({ statusCode: 403, statusMessage: 'Open the configured storefront URL to check out.' })
  }
  const token = randomBytes(32).toString('hex')
  const { positions, objects, ...mainDesign } = design
  const form = new URLSearchParams({
    mode: 'payment',
    'adaptive_pricing[enabled]': 'false',
    'payment_method_types[0]': 'card',
    success_url: origin + '/complete?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: origin + '/?checkout=cancelled',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': price.currency,
    'line_items[0][price_data][unit_amount]': String(price.amount),
    'line_items[0][price_data][product_data][name]': 'Custom Christmas ornament STL',
    'metadata[product]': currentProduct,
    'metadata[design]': JSON.stringify(mainDesign),
    'metadata[positions]': JSON.stringify(positions),
    'metadata[objects]': JSON.stringify(objects),
    'metadata[download_key]': hash(token)
  })
  const session = await stripe(event, '', form)
  if (!session.url || new URL(session.url).hostname !== 'checkout.stripe.com') {
    throw createError({ statusCode: 502, statusMessage: 'Stripe did not return a checkout link.' })
  }
  setCookie(event, cookieName(session.id), token, {
    httpOnly: true, sameSite: 'lax', secure: origin.startsWith('https:'), path: '/', maxAge: 60 * 60 * 24 * 30
  })
  return { url: session.url }
}

export async function requirePaidDesign(event: H3Event) {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'Referrer-Policy', 'no-referrer')
  const id = getQuery(event).session_id
  if (typeof id !== 'string' || !/^cs_(test|live)_[a-zA-Z0-9]{1,160}$/.test(id)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid checkout session.' })
  }
  const token = getCookie(event, cookieName(id))
  if (!token) throw createError({ statusCode: 403, statusMessage: 'Open this link in the browser used for checkout.' })
  const session = await stripe(event, '/' + id)
  const metadata = session.metadata
  const boundKey = metadata?.download_key
  const orderPrice = metadata && products.get(metadata.product)
  if (!metadata || !orderPrice || !boundKey ||
      !/^[a-f0-9]{64}$/.test(boundKey) ||
      !timingSafeEqual(Buffer.from(boundKey, 'hex'), Buffer.from(hash(token), 'hex'))) {
    throw createError({ statusCode: 403, statusMessage: 'This checkout is unavailable.' })
  }
  if (session.mode !== 'payment' || session.status !== 'complete' || session.payment_status !== 'paid' ||
      session.amount_total !== orderPrice.amount || session.currency !== orderPrice.currency) {
    throw createError({ statusCode: 402, statusMessage: 'Payment has not been confirmed.' })
  }
  const saved = JSON.parse(metadata.design ?? 'null')
  if (saved && metadata.positions) saved.positions = JSON.parse(metadata.positions)
  if (saved && metadata.objects) saved.objects = JSON.parse(metadata.objects)
  const design = validateDesign(saved)
  if (!design) throw createError({ statusCode: 404, statusMessage: 'The ornament design could not be found.' })
  let style = design.style
  if (metadata.product === 'evergreen-ornament-v1') style = 'relief'
  if (style === 'frame' && metadata.product === 'evergreen-ornament-v4') style = 'frame-rails'
  if (style === 'frame' && ['evergreen-ornament-v5', 'evergreen-ornament-v6'].includes(metadata.product)) style = 'frame-docked'
  return { design, style,
    legacyOutline: metadata.product === 'evergreen-ornament-v1' || metadata.product === 'evergreen-ornament-v2',
    legacyRoundLoop: metadata.product !== currentProduct && metadata.product !== 'evergreen-ornament-v6' }
}
