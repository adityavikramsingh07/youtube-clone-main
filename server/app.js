import path from 'node:path'
import express from 'express'
import { ApiError } from './youtube.js'

export function createApp({ source, isDemo, webDir }) {
  const app = express()
  app.disable('x-powered-by')

  app.get('/api/videos', async (req, res) => {
    const q = String(req.query.q ?? '').trim().slice(0, 100)
    const page = String(req.query.page ?? '')
    if (!/^[\w-]{0,100}$/.test(page)) throw new ApiError(400, 'Wrong page.')
    res.json({ ...(await (q ? source.search(q, page) : source.popular(page))), demo: isDemo })
  })

  app.get('/api/videos/:id', async (req, res) => {
    if (!/^[\w-]{1,20}$/.test(req.params.id)) throw new ApiError(404, 'Video not found.')
    res.json({ ...(await source.video(req.params.id)), demo: isDemo })
  })

  app.use('/api', () => {
    throw new ApiError(404, 'Not found.')
  })
  app.use(express.static(webDir))
  app.get('/{*path}', (_req, res) => res.sendFile(path.join(webDir, 'index.html')))

  app.use((err, _req, res, _next) => {
    if (err instanceof ApiError) return res.status(err.status).json({ error: err.message })
    if (err.status === 404) return res.status(404).send('Run "npm run build" first to create the web page.')
    console.error(err)
    res.status(500).json({ error: 'Something went wrong.' })
  })
  return app
}
