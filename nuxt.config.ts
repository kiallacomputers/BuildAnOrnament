export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  css: ['~/assets/main.css'],
  runtimeConfig: {
    stripeSecretKey: '',
    siteUrl: 'http://localhost:3000'
  },
  nitro: {
    serverAssets: [{ baseName: 'fonts', dir: 'public/fonts' }]
  },
  app: {
    head: {
      title: 'Print a Bauble · Christmas Ornament Designer',
      meta: [
        { name: 'description', content: 'Design a personalised Christmas ornament and download the STL to 3D print at home.' },
        { name: 'referrer', content: 'no-referrer' }
      ],
      link: [{ rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }]
    }
  }
})
