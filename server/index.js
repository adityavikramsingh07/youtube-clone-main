import path from 'node:path'
import { createApp } from './app.js'
import { demo } from './demo.js'
import { createYouTube } from './youtube.js'

const key = process.env.YOUTUBE_API_KEY
const port = Number(process.env.PORT ?? 3000)

createApp({
  source: key ? createYouTube({ key }) : demo,
  isDemo: !key,
  webDir: path.resolve(import.meta.dirname, '../dist'),
}).listen(port, () => {
  console.log(`Open http://localhost:${port}`)
  if (!key) console.log('No YOUTUBE_API_KEY found, so demo videos are shown.')
})
