import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

/** Inyecta en dist/sw.js la versión del build y la lista de archivos a precargar. */
function swPrecache(): Plugin {
  let outDir = 'dist'
  return {
    name: 'sw-precache',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir
    },
    closeBundle() {
      const files: string[] = []
      const walk = (dir: string, rel = '') => {
        for (const e of readdirSync(dir, { withFileTypes: true })) {
          const r = rel ? `${rel}/${e.name}` : e.name
          if (e.isDirectory()) walk(join(dir, e.name), r)
          else if (r !== 'sw.js' && !r.endsWith('.map')) files.push(r)
        }
      }
      walk(outDir)
      files.sort()
      const hash = createHash('sha256')
      for (const f of files) hash.update(f).update(readFileSync(join(outDir, f)))
      const swPath = join(outDir, 'sw.js')
      const sw = readFileSync(swPath, 'utf8')
        .replace("const VERSION = 'dev'", `const VERSION = '${hash.digest('hex').slice(0, 10)}'`)
        .replace('/*PRECACHE*/', files.filter((f) => f !== 'index.html').map((f) => `, './${f}'`).join(''))
      writeFileSync(swPath, sw)
    },
  }
}

// En GitHub Pages la app vive en /paep/; en local, en /.
export default defineConfig({
  base: process.env.PAGES_BASE ?? '/',
  plugins: [react(), tailwindcss(), swPrecache()],
  build: {
    rollupOptions: {
      output: {
        // React casi nunca cambia: en su propio archivo se conserva en caché entre versiones.
        manualChunks: (id) => (id.includes('node_modules/react') || id.includes('node_modules/scheduler') ? 'react' : undefined),
      },
    },
  },
})
