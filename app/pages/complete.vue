<script setup>
const route = useRoute()
useSeoMeta({ title: 'Your ornament · Print a Bauble', robots: 'noindex' })
const sessionId = typeof route.query.session_id === 'string' ? route.query.session_id : ''
const query = new URLSearchParams({ session_id: sessionId }).toString()
const { data, error, status, refresh } = await useFetch('/api/order?' + query, { server: false, retry: 0 })
</script>

<template>
  <StudioHeader />
  <main class="shell complete">
    <section class="complete-card">
      <div class="eyebrow">✳ PRINT A BAUBLE</div>
      <template v-if="data">
        <h1>Ready to <em>print.</em></h1>
        <p>Your payment is confirmed. Download the STL for <strong>{{ data.name }}</strong>.</p>
        <a class="primary" :href="'/api/download?' + query" download>Download STL</a>
        <div v-if="data.separateCuff" class="part-downloads">
          <p>For a two-colour print, import both parts together as one multipart model in your slicer and assign a filament to each.</p>
          <a class="secondary" :href="'/api/download?' + query + '&part=body'" download>Download body STL</a>
          <a class="secondary" :href="'/api/download?' + query + '&part=cuff'" download>Download cuff STL</a>
        </div>
        <div v-if="data.raisedParts" class="part-downloads">
          <p>For two colours, import the backing and raised details together as one multipart model. With the whole STL, you can also switch filament at the top of the {{ data.baseHeight }} mm backing.</p>
          <a class="secondary" :href="'/api/download?' + query + '&part=base'" download>Download backing STL</a>
          <a class="secondary" :href="'/api/download?' + query + '&part=accent'" download>Download raised details STL</a>
        </div>
        <p class="checkout-note">Keep this page bookmarked to download again in this browser within 30 days.</p>
      </template>
      <template v-else-if="error">
        <h1>Download pending</h1>
        <p role="alert">{{ error.data?.statusMessage || 'We could not verify this checkout.' }}</p>
        <button class="primary" type="button" @click="refresh()">Check again</button>
      </template>
      <template v-else>
        <h1>Checking your payment</h1>
        <p role="status">{{ status === 'pending' ? 'Contacting Stripe…' : 'Loading…' }}</p>
      </template>
      <NuxtLink to="/" class="return-link">Back to the studio</NuxtLink>
    </section>
  </main>
</template>
