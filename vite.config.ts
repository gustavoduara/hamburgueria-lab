import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Caminhos relativos: o site abre em qualquer pasta, inclusive em hospedagens estáticas.
  base: './',
  plugins: [react()],
  build: {
    // O pacote do 3D é grande de propósito, mas só é baixado quando o montador abre.
    chunkSizeWarningLimit: 1100,
  },
})
