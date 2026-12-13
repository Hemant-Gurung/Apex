import { writeFile } from 'node:fs/promises'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Lets the /en/admin screen save src/content/*.json. Dev server only (`apply: 'serve'`), so the
// built site has no write endpoint and needs no login.
// ponytail: files on disk are the database. Swap for a real API + auth when non-developers must
// edit the live site.
const contentAdmin = (): Plugin => ({
  name: 'content-admin',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__admin/save', (req, res) => {
      const file = new URL(req.url ?? '', 'http://x').searchParams.get('file') ?? ''
      const origin = req.headers.origin
      // Same-origin POSTs only, so another site open in the browser cannot overwrite content.
      if (req.method !== 'POST' || !['products', 'site'].includes(file) || !origin || new URL(origin).host !== req.headers.host) {
        res.statusCode = 403
        return res.end()
      }
      let body = ''
      req.on('data', (chunk) => (body += chunk))
      req.on('end', async () => {
        try {
          const json = JSON.stringify(JSON.parse(body), null, 2) + '\n'
          await writeFile(new URL(`./src/content/${file}.json`, import.meta.url), json)
          res.end('ok')
        } catch {
          res.statusCode = 400
          res.end()
        }
      })
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), contentAdmin()],
})
