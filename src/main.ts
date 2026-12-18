import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/syne'
import '@fontsource/dm-mono/400.css'
import '@fontsource/dm-mono/500.css'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@unocss/reset/tailwind.css'
import 'virtual:uno.css'
import './styles/global.scss'
import App from './App.vue'
import router from './app/router'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.mount('#app')