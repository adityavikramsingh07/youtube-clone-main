// Made-up videos, so the app runs without a key. They have no real video behind them.

import { ApiError } from './youtube.js'

const TOPICS = [
  ['How neural networks learn', 'Plain Maths', '12:41', '#2f4858', 'A slow, visual walk through gradient descent with one tiny network.'],
  ['Making dosa batter at home', 'Kitchen on Third Street', '8:05', '#b5651d', 'Rice, dal, water and patience. Includes what to do in cold weather.'],
  ['Night train from Lucknow to Pune', 'Window Seat', '24:18', '#1f3a5f', 'Twenty six hours of stations, tea and changing landscapes.'],
  ['Docker in 15 minutes', 'Ship It Slowly', '15:00', '#0b6e6e', 'Images, containers and volumes, with one small web app.'],
  ['Restoring a 1972 bicycle', 'Rust and Grease', '31:52', '#7a3b2e', 'Taking it apart, cleaning every bearing and a first ride.'],
  ['Monsoon birds of the Western Ghats', 'Field Notes', '18:27', '#2e6b3e', 'Eleven birds and the sounds they make in the rain.'],
  ['Five chess endings to know', 'Quiet Moves', '9:36', '#4a4e69', 'King and pawn endings that decide most beginner games.'],
  ['What is a vector database?', 'Plain Maths', '10:12', '#5b3f8c', 'Why searching by meaning needs a different kind of index.'],
  ['Learning tabla: week one', 'Two Hands', '6:44', '#8c2f39', 'Sitting, hand position and the first four sounds.'],
  ['Balcony garden on a small budget', 'Pots and Pans', '13:20', '#55702b', 'Chillies, mint and tomatoes in old paint buckets.'],
  ['Python tips from code reviews', 'Ship It Slowly', '16:09', '#30507a', 'Seven small changes that make code easier to read.'],
  ['Stars you can see from a city', 'Field Notes', '11:55', '#26304f', 'Finding Orion, Taurus and Jupiter without a telescope.'],
]

function picture(title, color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="${color}"/><circle cx="270" cy="150" r="90" fill="#fff" opacity=".1"/><text x="20" y="100" fill="#fff" font-family="sans-serif" font-size="19" font-weight="600">${title.split(' ').slice(0, 3).join(' ').replace(/&/g, '&amp;')}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const VIDEOS = TOPICS.map(([title, channel, duration, color, description], i) => ({
  id: `demo-${i + 1}`,
  title,
  description,
  thumbnail: picture(title, color),
  publishedAt: new Date(Date.UTC(2026, 10 - i, 3 + i)).toISOString(),
  duration,
  views: 1200 * (i + 1) ** 3,
  likes: 40 * (i + 1) ** 2,
  channel: { name: channel, image: null, subscribers: 900 * (i + 2) ** 2 },
}))

export const demo = {
  popular: async () => ({ videos: VIDEOS, next: null }),
  search: async (q) => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    const found = VIDEOS.filter((v) => words.every((w) => `${v.title} ${v.description} ${v.channel.name}`.toLowerCase().includes(w)))
    return { videos: found, next: null }
  },
  video: async (id) => {
    const video = VIDEOS.find((v) => v.id === id)
    if (!video) throw new ApiError(404, 'Video not found.')
    return video
  },
}
