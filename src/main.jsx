import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ago, short } from './format.js'
import './styles.css'

async function api(path, signal) {
  const res = await fetch(`/api${path}`, { signal }).catch((e) => {
    if (e.name === 'AbortError') throw e
    throw new Error('Cannot reach the server.')
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? 'Something went wrong.')
  return body
}

function Header() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const q = params.get('q') ?? ''

  function search(e) {
    e.preventDefault()
    const text = new FormData(e.currentTarget).get('q').trim()
    navigate(text ? `/?q=${encodeURIComponent(text)}` : '/')
  }

  return (
    <header className="top">
      <Link to="/" className="brand">Video browser</Link>
      <form role="search" onSubmit={search}>
        <input key={q} name="q" type="search" defaultValue={q} placeholder="Search videos" aria-label="Search videos" maxLength={100} />
        <button>Search</button>
      </form>
    </header>
  )
}

function DemoNote() {
  return <p className="note">These are demo videos. Add a YouTube API key to see real ones.</p>
}

function List() {
  const [params] = useSearchParams()
  const q = params.get('q') ?? ''
  const [state, setState] = useState({ videos: [], next: null, demo: false })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const end = useRef(null)

  const load = useCallback(async (page, signal) => {
    setLoading(true)
    setError('')
    try {
      const data = await api(`/videos?${new URLSearchParams({ q, page })}`, signal)
      setState((old) => {
        const known = new Set(page ? old.videos.map((v) => v.id) : [])
        return { ...data, videos: [...(page ? old.videos : []), ...data.videos.filter((v) => !known.has(v.id))] }
      })
    } catch (e) {
      if (e.name === 'AbortError') return // a newer search replaced this one
      setError(e.message)
    }
    setLoading(false)
  }, [q])

  useEffect(() => {
    const control = new AbortController()
    setState({ videos: [], next: null, demo: false })
    load('', control.signal)
    document.title = q ? `${q} · Video browser` : 'Video browser'
    return () => control.abort()
  }, [q, load])

  // Load the next page when the end of the list comes near
  useEffect(() => {
    if (!state.next || loading || error) return
    const watcher = new IntersectionObserver(([e]) => e.isIntersecting && load(state.next), { rootMargin: '400px' })
    watcher.observe(end.current)
    return () => watcher.disconnect()
  }, [state.next, loading, error, load])

  return (
    <main>
      <h1>{q ? `Results for “${q}”` : 'Popular now'}</h1>
      {state.demo && <DemoNote />}
      <ul className="grid">
        {state.videos.map((v) => <li key={v.id}><Card video={v} /></li>)}
      </ul>
      {loading && <p role="status">Loading…</p>}
      {!loading && !error && state.videos.length === 0 && <p>No videos found. Try other words.</p>}
      {error && <p role="alert">{error} <button onClick={() => load(state.next ?? '')}>Try again</button></p>}
      <div ref={end} />
    </main>
  )
}

function Card({ video }) {
  return (
    <Link to={`/watch/${video.id}`} className="card">
      <span className="thumb">
        <img src={video.thumbnail} alt="" loading="lazy" width="320" height="180" />
        {video.duration && <span className="time">{video.duration}</span>}
      </span>
      <span className="title">{video.title}</span>
      <span className="meta">{video.channel.name}</span>
      <span className="meta">{video.views !== null && `${short(video.views)} views, `}{ago(video.publishedAt)}</span>
    </Link>
  )
}

function Watch() {
  const { id } = useParams()
  const [video, setVideo] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const control = new AbortController()
    setVideo(null)
    setError('')
    api(`/videos/${encodeURIComponent(id)}`, control.signal)
      .then((v) => { setVideo(v); document.title = `${v.title} · Video browser` })
      .catch((e) => e.name !== 'AbortError' && setError(e.message))
    return () => control.abort()
  }, [id])

  if (error) return <main><p role="alert">{error}</p><Link to="/">Back to all videos</Link></main>
  if (!video) return <main><p role="status">Loading…</p></main>

  return (
    <main className="watch">
      <div className="player">
        {video.demo
          ? <img src={video.thumbnail} alt="" />
          : <iframe src={`https://www.youtube-nocookie.com/embed/${video.id}`} title={video.title} allow="encrypted-media; picture-in-picture; fullscreen" />}
      </div>
      {video.demo && <DemoNote />}
      <h1>{video.title}</h1>
      <p className="meta">
        {video.views !== null && `${short(video.views)} views, `}{ago(video.publishedAt)}{video.likes !== null && `, ${short(video.likes)} likes`}
      </p>
      <div className="channel">
        {video.channel.image && <img src={video.channel.image} alt="" width="40" height="40" />}
        <div>
          <strong>{video.channel.name}</strong>
          {video.channel.subscribers !== null && <div className="meta">{short(video.channel.subscribers)} subscribers</div>}
        </div>
      </div>
      {video.description && <p className="description">{video.description}</p>}
    </main>
  )
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Header />
    <Routes>
      <Route path="/" element={<List />} />
      <Route path="/watch/:id" element={<Watch />} />
      <Route path="*" element={<main><h1>Page not found</h1><Link to="/">Back to all videos</Link></main>} />
    </Routes>
    <footer>Uses the YouTube Data API. Not made by or connected to YouTube.</footer>
  </BrowserRouter>,
)
