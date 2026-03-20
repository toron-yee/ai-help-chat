import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import './styles/app.css'
import { APP_TITLE } from './config/app'

document.title = APP_TITLE

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
