// Gets videos from the YouTube Data API. The key stays here on the server and never reaches the browser.

const API = 'https://www.googleapis.com/youtube/v3/'
const CACHE_MS = 10 * 60 * 1000 // one search costs 100 of the 10,000 free daily units, so repeat searches are saved

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

/** "PT1H2M5S" becomes "1:02:05" */
export function formatDuration(iso) {
  const parts = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso ?? '')
  if (!parts) return ''
  const [d, h, m, s] = parts.slice(1).map((n) => Number(n ?? 0))
  const hours = d * 24 + h
  if (hours + m + s === 0) return 'Live'
  const two = (n) => String(n).padStart(2, '0')
  return hours ? `${hours}:${two(m)}:${two(s)}` : `${m}:${two(s)}`
}

function shape(video, channel) {
  const { snippet, statistics = {}, contentDetails = {} } = video
  const number = (n) => (n === undefined ? null : Number(n)) // creators can hide these
  return {
    id: video.id,
    title: snippet.title,
    description: snippet.description,
    thumbnail: snippet.thumbnails.medium.url,
    publishedAt: snippet.publishedAt,
    duration: formatDuration(contentDetails.duration),
    views: number(statistics.viewCount),
    likes: number(statistics.likeCount),
    channel: {
      name: snippet.channelTitle,
      image: channel?.snippet.thumbnails.default.url ?? null,
      subscribers: number(channel?.statistics.subscriberCount),
    },
  }
}

export function createYouTube({ key, fetch = globalThis.fetch, now = Date.now }) {
  const cache = new Map()

  async function get(path, params) {
    const query = new URLSearchParams({ ...params, key })
    const res = await fetch(`${API}${path}?${query}`)
    if (res.ok) return res.json()
    if (res.status === 403) throw new ApiError(503, 'The YouTube key was refused or has used its free limit for today.')
    throw new ApiError(502, 'YouTube did not answer. Please try again.')
  }

  async function saved(name, load) {
    const hit = cache.get(name)
    if (hit && now() - hit.at < CACHE_MS) return hit.value
    const value = await load()
    if (cache.size >= 200) cache.delete(cache.keys().next().value)
    cache.set(name, { at: now(), value })
    return value
  }

  async function details(ids) {
    if (!ids.length) return []
    const { items: videos } = await get('videos', { part: 'snippet,contentDetails,statistics', id: ids.join() })
    const channelIds = [...new Set(videos.map((v) => v.snippet.channelId))]
    const { items: channels = [] } = await get('channels', { part: 'snippet,statistics', id: channelIds.join() })
    const byId = new Map(channels.map((c) => [c.id, c]))
    return videos.map((v) => shape(v, byId.get(v.snippet.channelId)))
  }

  return {
    popular: (page = '') =>
      saved(`popular ${page}`, async () => {
        const list = await get('videos', { part: 'id', chart: 'mostPopular', regionCode: 'IN', maxResults: 24, ...(page && { pageToken: page }) })
        return { videos: await details(list.items.map((i) => i.id)), next: list.nextPageToken ?? null }
      }),
    search: (q, page = '') =>
      saved(`search ${q.toLowerCase()} ${page}`, async () => {
        const list = await get('search', { part: 'id', type: 'video', q, maxResults: 24, safeSearch: 'moderate', ...(page && { pageToken: page }) })
        return { videos: await details(list.items.map((i) => i.id.videoId)), next: list.nextPageToken ?? null }
      }),
    video: (id) =>
      saved(`video ${id}`, async () => {
        const [video] = await details([id])
        if (!video) throw new ApiError(404, 'Video not found.')
        return video
      }),
  }
}
