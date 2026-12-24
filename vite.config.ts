import { resolve } from 'node:path'
import { defineConfig, runnerImport, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { markSvg } from './src/brand/marks.ts'
import { paletteCss, paletteOf } from './src/house/palette.ts'
import type { House } from './src/house/types'

// Qual restaurante este site mostra. Sem a variável CASA, é a Empilha.
// Exemplo: CASA=../outra-pasta/casa.ts npm run build -- --outDir ../saida
const housePath = resolve(process.env.CASA ?? 'src/house/empilha.ts')

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

// Coloca nome, cores, ícone e textos da casa no que fica fora do React.
function housePlugin(house: House): Plugin {
  const colors = paletteOf(house)
  const files: Record<string, { type: string; source: string }> = {
    'favicon.svg': { type: 'image/svg+xml', source: markSvg(house.brand) },
    'manifest.webmanifest': {
      type: 'application/manifest+json',
      source: JSON.stringify({
        name: house.title,
        short_name: house.name,
        description: house.description,
        lang: 'pt-BR',
        start_url: './#/',
        scope: './',
        display: 'standalone',
        background_color: colors.paper,
        theme_color: colors.paper,
        icons: [{ src: './favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      }),
    },
  }
  const values: Record<string, string> = {
    name: house.name,
    the: house.the,
    title: house.title,
    description: house.description,
    palette: paletteCss(house),
    robots: house.demo ? 'noindex, nofollow' : 'index, follow',
    ...colors,
  }
  return {
    name: 'casa',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html.replace(/%casa\.(\w+)%/g, (_, key: string) => escapeHtml(values[key] ?? '')),
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const file = files[(request.url ?? '').split('?')[0].slice(1)]
        if (!file) return next()
        response.setHeader('Content-Type', file.type)
        response.end(file.source)
      })
    },
    generateBundle() {
      for (const [fileName, { source }] of Object.entries(files)) this.emitFile({ type: 'asset', fileName, source })
    },
  }
}

// Com AVULSO=1 o site sai num arquivo só, que abre com dois cliques, sem servidor. O navegador
// bloqueia módulos e arquivos com "crossorigin" quando a página vem direto do disco.
// Serve para mostrar; para publicar, o build normal é melhor, porque baixa o 3D só quando precisa.
const standalone = Boolean(process.env.AVULSO)

const standalonePlugin: Plugin = {
  name: 'avulso',
  transformIndexHtml: {
    order: 'post',
    handler: (html) =>
      html
        .replace(/<script type="module" crossorigin/g, '<script defer')
        .replace(/ crossorigin(?=[ >])/g, '')
        .replace(/\s*<link rel="manifest"[^>]*>/, ''),
  },
}

export default defineConfig(async () => {
  const { module } = await runnerImport<{ default: House }>(housePath)
  return {
    // Caminhos relativos: o site abre em qualquer pasta, inclusive em hospedagens estáticas.
    base: './',
    plugins: [react(), housePlugin(module.default), ...(standalone ? [standalonePlugin] : [])],
    resolve: { alias: { '@house': housePath } },
    build: {
      // O pacote do 3D é grande de propósito, mas só é baixado quando o montador abre.
      chunkSizeWarningLimit: 1100,
      emptyOutDir: true,
      ...(standalone && {
        chunkSizeWarningLimit: 3000,
        cssCodeSplit: false,
        assetsInlineLimit: 200_000, // as fontes vão dentro do CSS
        rolldownOptions: { output: { format: 'iife' as const, codeSplitting: false } },
      }),
    },
  }
})
