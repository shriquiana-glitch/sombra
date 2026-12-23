import { defineConfig } from 'vite'

export default defineConfig({
  build: { rollupOptions: { input: { main:'index.html', duel:'duel.html' } } }
})
