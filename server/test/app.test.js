import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApp } from '../app.js'
import { demo } from '../demo.js'
import { createYouTube, formatDuration } from '../youtube.js'

const json = (body, status = 200) => new Response(JSON.stringify(body), { status })

/** A fake YouTube that answers like the real one and remembers every request. */
function fakeYouTube() {
  const calls = []
  const fetch = async (address) => {
    const url = new URL(address)
    calls.push(url)
    const kind = url.pathname.split('/').pop()
    const ids = url.searchParams.get('id')?.split(',')
    if (kind === 'search') {
      const second = url.searchParams.get('pageToken') === 'P2'
      return json({ items: [{ id: { videoId: second ? 'v3' : 'v1' } }], ...(!second && { nextPageToken: 'P2' }) })
    }
    if (kind === 'channels') return json({ items: [] }) // a deleted channel must not break the page
    return json({
      items: ids.filter((id) => id !== 'gone').map((id) => ({
        id,
        snippet: { title: `Title ${id}`, description: '', channelId: 'c1', channelTitle: 'Chan', publishedAt: '2026-01-01T00:00:00Z', thumbnails: { medium: { url: 'x' } } },
        contentDetails: { duration: 'PT5S' },
        statistics: { viewCount: '10' },
      })),
    })
  }
  return { fetch, calls }
}

test('formatDuration', () => {
  const cases = { PT5S: '0:05', PT4M: '4:00', PT12M3S: '12:03', PT1H5S: '1:00:05', P1DT2H: '26:00:00', P0D: 'Live', PT0S: 'Live' }
  for (const [iso, text] of Object.entries(cases)) assert.equal(formatDuration(iso), text, iso)
})

test('search returns full videos and the next page', async () => {
  const { fetch } = fakeYouTube()
  const yt = createYouTube({ key: 'k', fetch })
  const first = await yt.search('cats')
  assert.equal(first.videos[0].id, 'v1')
  assert.equal(first.videos[0].duration, '0:05')
  assert.equal(first.videos[0].likes, null)
  assert.equal(first.next, 'P2')
  const second = await yt.search('cats', first.next)
  assert.equal(second.videos[0].id, 'v3')
  assert.equal(second.next, null)
})

test('the same search is saved for ten minutes', async () => {
  let time = 0
  const { fetch, calls } = fakeYouTube()
  const yt = createYouTube({ key: 'k', fetch, now: () => time })
  await yt.search('cats')
  await yt.search('CATS')
  assert.equal(calls.length, 3)
  time = 11 * 60 * 1000
  await yt.search('cats')
  assert.equal(calls.length, 6)
})

test('errors are clear and never contain the key', async () => {
  const yt = createYouTube({ key: 'secret-key', fetch: async () => json({}, 403) })
  await assert.rejects(yt.search('x'), (e) => e.status === 503 && !e.message.includes('secret-key'))
  await assert.rejects(createYouTube({ key: 'k', fetch: fakeYouTube().fetch }).video('gone'), { status: 404 })
})

test('web API with demo videos', async (t) => {
  const server = createApp({ source: demo, isDemo: true, webDir: '/tmp/none' }).listen(0)
  await new Promise((r) => server.once('listening', r))
  t.after(() => server.close())
  const get = async (p) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${p}`)
    return { status: res.status, body: await res.json().catch(() => null) }
  }
  assert.equal((await get('/api/videos')).body.videos.length, 12)
  assert.deepEqual((await get('/api/videos?q=docker')).body.videos.map((v) => v.id), ['demo-4'])
  assert.equal((await get('/api/videos/demo-2')).body.title, 'Making dosa batter at home')
  assert.equal((await get('/api/videos/nope')).status, 404)
  assert.equal((await get('/api/videos?page=%26key%3D1')).status, 400)
  assert.equal((await get('/api/other')).status, 404)
})
