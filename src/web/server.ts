import Fastify from 'fastify'
import fastifyStatic from '@fastify/static'
import path from 'path'
import { fileURLToPath } from 'url'
import type { Store } from '../db/store.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export async function startWebServer(store: Store, port: number) {
  const app = Fastify({ logger: false })

  await app.register(fastifyStatic, {
    root: path.join(__dirname, 'public'),
    prefix: '/',
  })

  app.get('/api/shames', async (req, reply) => {
    const { page = '1', limit = '50' } = req.query as Record<string, string>
    const p = Math.max(1, parseInt(page, 10))
    const l = Math.min(100, Math.max(1, parseInt(limit, 10)))
    const records = store.getShameRecords(l, (p - 1) * l)
    return records
  })

  app.get('/api/leaderboard', async () => {
    return store.getLeaderboard(10)
  })

  app.get('/api/stats', async () => {
    return store.getStats()
  })

  await app.listen({ port, host: '0.0.0.0' })
  console.log(`[web] shame list live at http://localhost:${port}`)
  return app
}
