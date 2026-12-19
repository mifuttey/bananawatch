import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search, Play, Info, X, ChevronLeft, ChevronRight, Star, Menu,
  Film, Tv, Home, TrendingUp, Wifi, WifiOff, Loader2, Clapperboard, ShieldCheck
} from 'lucide-react'

type MediaType = 'movie' | 'tv'
type Item = {
  id: string
  title: string
  year: string
  rating: string
  image: string
  backdrop: string
  summary: string
  genres: string[]
  type: MediaType
  imdbId?: string
}


const IMG = (url: string, w = 500) => {
  if (!url) return ''
  // upgrade tvmaze images
  const u = url.replace('http://', 'https://')
  return `https://images.weserv.nl/?url=${encodeURIComponent(u.replace(/^https?:\/\//, ''))}&w=${w}&fit=cover&output=webp`
}

const stripHtml = (s: string) => (s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,' ').trim()

const tvmazeToItem = (show: any): Item => {
  const image = show?.image?.original || show?.image?.medium || ''
  const year = (show?.premiered || '').slice(0, 4) || '—'
  const rating = show?.rating?.average ? String(show.rating.average) : 'N/A'
  return {
    id: `tv-${show.id}`,
    title: show.name || 'Untitled',
    year,
    rating,
    image: image ? IMG(image, 500) : '',
    backdrop: image ? IMG(image, 1200) : '',
    summary: stripHtml(show.summary || 'No description available.'),
    genres: Array.isArray(show.genres) ? show.genres : [],
    type: 'tv',
    imdbId: show?.externals?.imdb || undefined,
  }
}

async function fetchJson(url: string, timeout = 9000) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeout)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(t)
  }
}

const FALLBACK_MOVIES: Item[] = [
  {id:'m1',title:'The Dark Knight',year:'2008',rating:'9.0',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/nMKdUUepR0i5zn0y1T4CsSB5chy.jpg&w=1200&fit=cover&output=webp',summary:'Batman raises the stakes in his war on crime with the help of Lt. Jim Gordon and District Attorney Harvey Dent, but a criminal mastermind known as the Joker turns Gotham upside down.',genres:['Action','Crime','Drama'],type:'movie',imdbId:'tt0468569'},
  {id:'m2',title:'Inception',year:'2010',rating:'8.8',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/ljsZTbVsrQSqZgWeep2B1QiDKuh.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg&w=1200&fit=cover&output=webp',summary:'A thief who steals corporate secrets through dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.',genres:['Action','Sci-Fi'],type:'movie',imdbId:'tt1375666'},
  {id:'m3',title:'Interstellar',year:'2014',rating:'8.7',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/rAiYTfKGqDCRIIqo664sY9XZIvQ.jpg&w=1200&fit=cover&output=webp',summary:'A team of explorers travel through a wormhole in space in an attempt to ensure humanity\'s survival as Earth becomes uninhabitable.',genres:['Adventure','Drama','Sci-Fi'],type:'movie',imdbId:'tt0816692'},
  {id:'m4',title:'The Matrix',year:'1999',rating:'8.7',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/icmmSD4vTTDKOq2vvdulafOGw93.jpg&w=1200&fit=cover&output=webp',summary:'A computer hacker learns about the true nature of reality and his role in the war against its controllers.',genres:['Action','Sci-Fi'],type:'movie',imdbId:'tt0133093'},
  {id:'m5',title:'Dune: Part Two',year:'2024',rating:'8.6',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg&w=1200&fit=cover&output=webp',summary:'Paul Atreides unites with the Fremen while on a warpath of revenge against the conspirators who destroyed his family.',genres:['Sci-Fi','Adventure'],type:'movie',imdbId:'tt15239678'},
  {id:'m6',title:'Spider-Man: Across the Spider-Verse',year:'2023',rating:'8.6',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg&w=1200&fit=cover&output=webp',summary:'Miles Morales catapults across the Multiverse, where he encounters a team of Spider-People charged with protecting its existence.',genres:['Animation','Action'],type:'movie',imdbId:'tt9362722'},
  {id:'m7',title:'The Batman',year:'2022',rating:'7.8',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/74xTEgt7R36Fpooo50r9T25onhq.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/b0PlSFdDwbyK0cf5RxwDpaOJQvQ.jpg&w=1200&fit=cover&output=webp',summary:'When a sadistic serial killer begins murdering key political figures in Gotham, Batman is forced to investigate the city\'s hidden corruption.',genres:['Crime','Mystery'],type:'movie',imdbId:'tt1877830'},
  {id:'m8',title:'Oppenheimer',year:'2023',rating:'8.5',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg&w=1200&fit=cover&output=webp',summary:'The story of J. Robert Oppenheimer\'s role in the development of the atomic bomb during World War II.',genres:['Drama','History'],type:'movie',imdbId:'tt15398776'},
  {id:'m9',title:'John Wick 4',year:'2023',rating:'7.7',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/vZloFAK7NmvMGKE7VkF5UHaz0I.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/7I6VUdPj6tQECNHdviJkUHD2u89.jpg&w=1200&fit=cover&output=webp',summary:'John Wick uncovers a path to defeating The High Table, but must face off against a new enemy with powerful alliances across the globe.',genres:['Action','Thriller'],type:'movie',imdbId:'tt10366206'},
  {id:'m10',title:'Parasite',year:'2019',rating:'8.5',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/hiKmpZMGZsrkA3cdce8a7Dpos1j.jpg&w=1200&fit=cover&output=webp',summary:'Greed and class discrimination threaten the newly formed symbiotic relationship between a wealthy family and a destitute clan.',genres:['Drama','Thriller'],type:'movie',imdbId:'tt6751668'},
  {id:'m11',title:'Avatar: The Way of Water',year:'2022',rating:'7.6',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/s16H6tpK2utvwDtzZ8Qy4qm5Emw.jpg&w=1200&fit=cover&output=webp',summary:'Jake Sully lives with his newfound family on Pandora, but a familiar threat returns to finish what was previously started.',genres:['Sci-Fi','Adventure'],type:'movie',imdbId:'tt1630029'},
  {id:'m12',title:'Top Gun: Maverick',year:'2022',rating:'8.3',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/62HCnUTziyWcpDaBO2i1DX17ljH.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/AaV1YIdWKnjAIAOe8UUKBFm327v.jpg&w=1200&fit=cover&output=webp',summary:'After thirty years, Maverick is still pushing the envelope as a top naval aviator, training a new generation for a dangerous mission.',genres:['Action','Drama'],type:'movie',imdbId:'tt1745960'},
]

const FALLBACK_TV: Item[] = [
  {id:'t1',title:'Breaking Bad',year:'2008',rating:'9.5',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg&w=1200&fit=cover&output=webp',summary:'A high school chemistry teacher turned methamphetamine producer partners with a former student to secure his family\'s future.',genres:['Drama','Crime'],type:'tv',imdbId:'tt0903747'},
  {id:'t2',title:'Game of Thrones',year:'2011',rating:'9.2',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/2OMB0ynKlyIenMJWI2Dy9IWT4c.jpg&w=1200&fit=cover&output=webp',summary:'Nine noble families fight for control over the lands of Westeros while an ancient enemy returns.',genres:['Drama','Fantasy'],type:'tv',imdbId:'tt0944947'},
  {id:'t3',title:'Stranger Things',year:'2016',rating:'8.7',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/uOOtwVbSr4QDjAGIifLDwpb2Pdl.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/56v2KjBlU4XaOv9rVYEQypROD7P.jpg&w=1200&fit=cover&output=webp',summary:'When a young boy vanishes, a small town uncovers a mystery involving secret experiments and supernatural forces.',genres:['Sci-Fi','Drama'],type:'tv',imdbId:'tt4574334'},
  {id:'t4',title:'The Last of Us',year:'2023',rating:'8.7',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg&w=1200&fit=cover&output=webp',summary:'After a global pandemic destroys civilization, a hardened survivor takes charge of a 14-year-old girl who may be humanity\'s last hope.',genres:['Drama','Action'],type:'tv',imdbId:'tt3581920'},
  {id:'t5',title:'The Boys',year:'2019',rating:'8.7',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/2zmTngn1tYC1AvfnrFLhxeD82hz.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/mGVrXeIjyecj6TKmwPVpHlscEmw.jpg&w=1200&fit=cover&output=webp',summary:'A group of vigilantes set out to take down corrupt superheroes who abuse their superpowers.',genres:['Action','Comedy'],type:'tv',imdbId:'tt1190634'},
  {id:'t6',title:'Arcane',year:'2021',rating:'9.0',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/fqldf2t8ztc9aiwn3k6mlX3tvRT.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/fqldf2t8ztc9aiwn3k6mlX3tvRT.jpg&w=1200&fit=cover&output=webp',summary:'Amid the stark discord of twin cities Piltover and Zaun, two sisters fight on rival sides of a war between magic technologies and clashing convictions.',genres:['Animation','Drama'],type:'tv',imdbId:'tt11126994'},
  {id:'t7',title:'Chernobyl',year:'2019',rating:'9.3',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/hlLXt2tOPT6RRnjiUmoxyG1LTFi.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/900tHlUYUkp7Ol04XFSoAaEIXcT.jpg&w=1200&fit=cover&output=webp',summary:'In April 1986, an explosion at the Chernobyl nuclear power plant becomes one of the world\'s worst man-made catastrophes.',genres:['Drama','History'],type:'tv',imdbId:'tt7366338'},
  {id:'t8',title:'Wednesday',year:'2022',rating:'8.5',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/9PFonBhy4cQy7Jz20NpMygczOkv.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/iHSwvRVsRyxpX7FE7GbviaDvgGZ.jpg&w=1200&fit=cover&output=webp',summary:'Wednesday Addams is sent to Nevermore Academy, where she attempts to master her psychic ability and solve a murder mystery.',genres:['Mystery','Comedy'],type:'tv',imdbId:'tt13443470'},
  {id:'t9',title:'The Mandalorian',year:'2019',rating:'8.7',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/eU1i6eHXlzMOlEq0ku1Rzq7Y4wA.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/9ijMGlJKqcslswWUzTEwScm82Gs.jpg&w=1200&fit=cover&output=webp',summary:'A lone bounty hunter makes his way through the outer reaches of the galaxy, far from the authority of the New Republic.',genres:['Sci-Fi','Adventure'],type:'tv',imdbId:'tt8111088'},
  {id:'t10',title:'Dark',year:'2017',rating:'8.8',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/apbrbWs8M9lyOpJYU5WXrpFbk1Z.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/qDKb6hCDsQJRHn6jFQcH0vf76r6.jpg&w=1200&fit=cover&output=webp',summary:'A family saga with a supernatural twist, set in a German town where the disappearance of two children exposes dark secrets.',genres:['Sci-Fi','Mystery'],type:'tv',imdbId:'tt5753856'},
  {id:'t11',title:'Peaky Blinders',year:'2013',rating:'8.8',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/vUUqzWa2LnHIVqkaKVlVGkVcZIW.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/wiE9doxiLwq3WCGamDIOb2PqBqc.jpg&w=1200&fit=cover&output=webp',summary:'A gangster family epic set in 1900s England, centering on a gang who sew razor blades in the peaks of their caps.',genres:['Crime','Drama'],type:'tv',imdbId:'tt2442560'},
  {id:'t12',title:'Shogun',year:'2024',rating:'8.7',image:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/7O4iVfOMQmdCSxhOg1WnzG1AgYT.jpg&w=500&fit=cover&output=webp',backdrop:'https://images.weserv.nl/?url=image.tmdb.org/t/p/w1280/5N8LOeRzt7kgRYjUQ3jkhT8MNr1.jpg&w=1200&fit=cover&output=webp',summary:'When a mysterious European ship is found marooned in a nearby fishing village, Lord Yoshii Toranaga discovers secrets that could tip the scales of power.',genres:['Drama','History'],type:'tv',imdbId:'tt2788316'},
]

function useAsyncData() {
  const [movies] = useState<Item[]>(FALLBACK_MOVIES)
  const [shows, setShows] = useState<Item[]>(FALLBACK_TV)
  const [loading, setLoading] = useState(true)
  const [source, setSource] = useState<'live'|'mixed'|'fallback'>('fallback')
  const [error, setError] = useState('')

  useEffect(() => {
    let dead = false
    ;(async () => {
      setLoading(true)
      let gotShows = false

      // Movies: curated featured picks (reliable, no CORS issues).

      // TV: TVMaze
      try {
        const data = await fetchJson('https://api.tvmaze.com/shows?page=1')
        const items = (Array.isArray(data) ? data : [])
          .filter((s:any)=>s?.image?.medium && s?.rating?.average)
          .sort((a:any,b:any)=>(b.rating.average||0)-(a.rating.average||0))
          .slice(0, 12)
          .map(tvmazeToItem)
        if (!dead && items.length >= 6) { setShows(items); gotShows = true }
      } catch {}
      if (!gotShows) {
        try {
          const data = await fetchJson('https://api.tvmaze.com/search/shows?q=drama')
          const items = (Array.isArray(data)?data:[]).map((r:any)=>r.show).filter(Boolean).slice(0,12).map(tvmazeToItem)
          if (!dead && items.length >= 6) { setShows(items); gotShows = true }
        } catch {}
      }

      if (!dead) {
        if (gotShows) { setSource('live'); setError('') }
        else { setSource('mixed'); setError('Live TV catalog unavailable right now. Showing featured picks.') }
        setLoading(false)
      }
    })()
    return () => { dead = true }
  }, [])

  return { movies, shows, loading, source, error }
}

function Poster({ item, onOpen }: { item: Item; onOpen: (i: Item) => void }) {
  const [broken, setBroken] = useState(false)
  return (
    <article className="card" onClick={() => onOpen(item)} onKeyDown={(e)=>{if(e.key==='Enter') onOpen(item)}} tabIndex={0} role="button" aria-label={`Open ${item.title}`}>
      <div className="card-poster">
        {!broken && item.image ? (
          <img src={item.image} alt={item.title} loading="lazy" onError={() => setBroken(true)} />
        ) : (
          <div className="poster-fallback">
            <div className="fallback-icon"><Clapperboard size={26} /></div>
            <div className="fallback-title">{item.title}</div>
          </div>
        )}
        <div className="card-badge type">{item.type === 'movie' ? 'Movie' : 'TV'}</div>
        <div className="card-rating"><Star size={12} fill="currentColor" /> {item.rating}</div>
        <div className="card-hover">
          <div className="card-play"><Play size={24} fill="currentColor" style={{marginLeft:2}} /></div>
        </div>
      </div>
      <div className="card-body">
        <div className="card-title">{item.title}</div>
        <div className="card-meta">
          <span>{item.year}</span>
          <span className="sep" />
          <span>{item.type === 'movie' ? 'Movie' : 'Series'}</span>
        </div>
      </div>
    </article>
  )
}

function Row({ title, subtitle, items, onOpen }: { title: string; subtitle?: string; items: Item[]; onOpen: (i: Item) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * (ref.current.clientWidth * 0.78), behavior: 'smooth' })
  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div className="section-title-wrap">
            <div className="section-bar" />
            <div>
              <h2 className="section-title">{title}</h2>
              {subtitle && <div className="section-sub">{subtitle}</div>}
            </div>
          </div>
          <button className="section-link" onClick={() => scroll(1)} aria-label={`Scroll ${title}`}>
            See more <ChevronRight size={16} />
          </button>
        </div>
        <div className="rail">
          <button className="rail-btn prev" aria-label="Scroll left" onClick={() => scroll(-1)}><ChevronLeft size={22} /></button>
          <div className="rail-track" ref={ref}>
            {items.map(item => <Poster key={item.id} item={item} onOpen={onOpen} />)}
          </div>
          <button className="rail-btn next" aria-label="Scroll right" onClick={() => scroll(1)}><ChevronRight size={22} /></button>
        </div>
      </div>
    </section>
  )
}

function SkeletonRow({ title }: { title: string }) {
  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div className="section-title-wrap">
            <div className="section-bar" />
            <div><h2 className="section-title">{title}</h2></div>
          </div>
        </div>
        <div className="rail">
          <div className="rail-track">
            {Array.from({length: 6}).map((_,i)=>(
              <div className="card skeleton-card" key={i}>
                <div className="card-poster skeleton" />
                <div className="skeleton skeleton-line" />
                <div className="skeleton skeleton-line short" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

type PlayerServer = { id: string; name: string; buildUrl: (item: Item) => string | null }
const SERVERS: PlayerServer[] = [
  { id:'vidsrc-to', name:'Server 1 (VidSrc.to)', buildUrl: (item) => item.imdbId ? `https://vidsrc.to/embed/${item.type === 'movie' ? 'movie' : 'tv'}/${item.imdbId}` : null },
  { id:'2embed', name:'Server 2 (2Embed)', buildUrl: (item) => item.imdbId ? (item.type === 'tv' ? `https://www.2embed.cc/embedtv/${item.imdbId}` : `https://www.2embed.cc/embed/${item.imdbId}`) : (item.type==='movie' ? `https://www.2embed.cc/embed/${encodeURIComponent(item.title)}` : null) },
  { id:'vidsrc-cc', name:'Server 3 (VidSrc.cc)', buildUrl: (item) => item.imdbId ? `https://vidsrc.cc/v2/embed/${item.type === 'movie' ? 'movie' : 'tv'}/${item.imdbId}` : null },
]

function Player({ item, onClose }: { item: Item; onClose: () => void }) {
  const [server, setServer] = useState(SERVERS[0].id)
  const [status, setStatus] = useState<'loading'|'ready'|'error'>('loading')
  const [key, setKey] = useState(0)
  const current = SERVERS.find(s=>s.id===server) || SERVERS[0]
  const url = current.buildUrl(item)
  const nextServer = () => {
    const idx = SERVERS.findIndex(s=>s.id===server)
    setServer(SERVERS[(idx+1)%SERVERS.length].id)
    setKey(k=>k+1)
  }

  useEffect(() => {
    if (!url) { setStatus('error'); return }
    setStatus('loading')
    const timer = window.setTimeout(() => {
      setStatus(s => s === 'loading' ? 'error' : s)
    }, 12000)
    return () => window.clearTimeout(timer)
  }, [url, key])

  useEffect(() => {
    const originalOpen = window.open
    window.open = () => null
    return () => { window.open = originalOpen }
  }, [])

  return (
    <div className="player" role="dialog" aria-modal="true" aria-label={`Playing ${item.title}`}>
      <div className="player-bar">
        <button className="icon-btn" onClick={onClose} aria-label="Close player"><X size={22} /></button>
        <div className="player-title">{item.title} {item.year !== '—' ? `(${item.year})` : ''}</div>
        <span className="shield-badge" title="Popups, new-tab redirects, top-level navigation, and downloads are blocked inside the player">
          <ShieldCheck size={14} /> Redirects blocked
        </span>
        <div className="server-select">
          <label htmlFor="server">Server</label>
          <select id="server" value={server} onChange={(e)=>{setServer(e.target.value); setKey(k=>k+1)}}>
            {SERVERS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <button className="icon-btn" onClick={()=>{setKey(k=>k+1); setStatus('loading')}} aria-label="Retry connection" title="Retry">
          <Loader2 size={18} className={status==='loading' ? 'spin' : ''} />
        </button>
      </div>
      <div className="player-frame-wrap">
        {url && status !== 'error' ? (
          <iframe
            key={`${server}-${key}`}
            className="player-frame"
            src={url}
            sandbox="allow-scripts allow-same-origin allow-presentation"
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
            referrerPolicy="no-referrer"
            title={`Player for ${item.title}`}
            onLoad={() => setStatus('ready')}
            onError={() => setStatus('error')}
          />
        ) : (
          <div className="player-fallback">
            <h2>Can’t connect to this server</h2>
            <p>{url ? 'This server timed out or failed to respond. Switch to another server to try playing this title.' : 'This title doesn’t have a compatible ID for the selected server. Try another server.'}</p>
            <div style={{display:'flex',gap:10,justifyContent:'center',flexWrap:'wrap'}}>
              <button className="btn btn-primary" onClick={nextServer}>Try next server</button>
              <button className="btn btn-secondary" onClick={onClose}>Back to browse</button>
            </div>
          </div>
        )}
      </div>
      <div style={{position:'absolute',bottom:14,left:20,zIndex:2,fontSize:12,color:'#bdbdc6',display:'flex',alignItems:'center',gap:8}}>
        <span className={`status-dot ${status==='ready'?'':status==='loading'?'warn':'error'}`} />
        {status==='loading' ? 'Connecting to server…' : status==='ready' ? 'Protected mode active: popups & redirects blocked.' : 'Connection issue. Try another server.'}
      </div>
    </div>
  )
}

function DetailsModal({ item, onClose, onPlay }: { item: Item; onClose: () => void; onPlay: (i: Item) => void }) {
  const [broken, setBroken] = useState(false)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={item.title} onMouseDown={(e)=>{ if(e.target===e.currentTarget) onClose() }}>
      <div className="modal">
        <button className="modal-close" onClick={onClose} aria-label="Close details"><X size={20} /></button>
        <div className="modal-hero">
          {!broken && (item.backdrop || item.image) ? (
            <img src={item.backdrop || item.image} alt="" onError={()=>setBroken(true)} />
          ) : <div className="modal-hero-fallback" />}
          <div className="modal-hero-overlay" />
          <div className="modal-hero-content">
            <div className="hero-badge" style={{marginBottom:12}}>{item.type === 'movie' ? 'Movie' : 'TV Series'}</div>
            <h2 className="modal-title">{item.title}</h2>
            <div className="hero-actions">
              <button className="btn btn-primary" onClick={() => onPlay(item)}><Play size={18} fill="currentColor" /> Play now</button>
              <button className="btn btn-secondary" onClick={onClose}>Close</button>
            </div>
          </div>
        </div>
        <div className="modal-body">
          <div className="modal-meta">
            <span className="rating"><Star size={14} fill="currentColor" /> {item.rating}</span>
            <span>{item.year}</span>
            <span>{item.type === 'movie' ? 'Movie' : 'TV Series'}</span>
            {item.imdbId && <span style={{color:'#8f8f99'}}>ID: {item.imdbId}</span>}
          </div>
          <div className="modal-grid">
            <div>
              <div className="modal-desc"><p>{item.summary}</p></div>
              {item.genres.length > 0 && (
                <div className="genre-tags">
                  {item.genres.map(g => <span className="tag" key={g}>{g}</span>)}
                </div>
              )}
            </div>
            <div className="modal-info">
              <div className="info-row"><span className="info-label">Type</span><span className="info-value">{item.type === 'movie' ? 'Movie' : 'TV Series'}</span></div>
              <div className="info-row"><span className="info-label">Year</span><span className="info-value">{item.year}</span></div>
              <div className="info-row"><span className="info-label">Rating</span><span className="info-value">{item.rating}</span></div>
              <div className="info-row"><span className="info-label">Genres</span><span className="info-value">{item.genres.length ? item.genres.join(', ') : '—'}</span></div>
              <div className="info-row"><span className="info-label">Playback</span><span className="info-value">Multiple servers available. If one fails, switch server.</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const { movies, shows, loading, source, error } = useAsyncData()
  const [view, setView] = useState<'home'|'movies'|'tv'|'search'>('home')
  const [query, setQuery] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [searchResults, setSearchResults] = useState<Item[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [selected, setSelected] = useState<Item | null>(null)
  const [playing, setPlaying] = useState<Item | null>(null)
  const [heroIndex, setHeroIndex] = useState(0)
  const [scrolled, setScrolled] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [mobileSearch, setMobileSearch] = useState(false)
  const [genreFilter, setGenreFilter] = useState('All')
  const [sortBy, setSortBy] = useState<'featured'|'rating'|'year'|'title'>('featured')
  const [sortOpen, setSortOpen] = useState(false)
  const [sortOpenSide, setSortOpenSide] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [descExpanded, setDescExpanded] = useState(false)
  const [autoplayHero, setAutoplayHero] = useState(true)
  const [compactCards, setCompactCards] = useState(false)

  const all = useMemo(() => [...movies, ...shows], [movies, shows])
  const heroItems = useMemo(() => (movies.length ? movies : all).slice(0, 5), [movies, all])
  const hero = heroItems[heroIndex % Math.max(heroItems.length, 1)]

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // hero autoplay handled below (respects settings)

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }) }, [view])

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      if (!t.closest('.sort-wrap-main')) setSortOpen(false)
      if (!t.closest('.sort-wrap-side')) setSortOpenSide(false)
      if (!t.closest('.settings-wrap')) setSettingsOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setSortOpen(false); setSortOpenSide(false); setSettingsOpen(false) } }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey) }
  }, [])

  useEffect(() => { setDescExpanded(false) }, [hero?.id])

  useEffect(() => {
    if (!autoplayHero || heroItems.length < 2) return
    const t = setInterval(() => setHeroIndex(i => (i + 1) % heroItems.length), 7000)
    return () => clearInterval(t)
  }, [heroItems.length, autoplayHero])

  const genres = useMemo(() => {
    const base = view === 'tv' ? shows : view === 'movies' ? movies : all
    const g = new Set<string>()
    base.forEach(i => i.genres.forEach(x => g.add(x)))
    return ['All', ...Array.from(g).slice(0, 10)]
  }, [all, movies, shows, view])

  const sortItems = (items: Item[]) => {
    const copy = [...items]
    if (sortBy === 'rating') copy.sort((a,b)=>(parseFloat(b.rating)||0)-(parseFloat(a.rating)||0))
    else if (sortBy === 'year') copy.sort((a,b)=>(parseInt(b.year)||0)-(parseInt(a.year)||0))
    else if (sortBy === 'title') copy.sort((a,b)=>a.title.localeCompare(b.title))
    return copy
  }

  const filteredMovies = useMemo(() => {
    const base = genreFilter === 'All' ? movies : movies.filter(m => m.genres.includes(genreFilter))
    return sortItems(base)
  }, [movies, genreFilter, sortBy])
  const filteredShows = useMemo(() => {
    const base = genreFilter === 'All' ? shows : shows.filter(s => s.genres.includes(genreFilter))
    return sortItems(base)
  }, [shows, genreFilter, sortBy])

  const openSearch = () => { setView('search'); setMobileNav(false); setMobileSearch(false); setTimeout(()=>document.getElementById('search-input')?.focus(), 50) }
  const go = (v: typeof view) => { setView(v); setMobileNav(false); setMobileSearch(false); setGenreFilter('All') }

  const runSearch = async (q: string) => {
    const term = q.trim()
    setQuery(term)
    setView('search')
    setMobileNav(false)
    setMobileSearch(false)
    if (!term) { setSearchResults([]); setSearchError(''); return }
    setSearching(true)
    setSearchError('')
    const results: Item[] = []
    try {
      const tvRes = await Promise.allSettled([
        fetchJson(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(term)}`),
        fetchJson(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(term)}%20`),
      ])
      const seenIds = new Set<string>()
      for (const r of tvRes) {
        if (r.status === 'fulfilled' && Array.isArray(r.value)) {
          for (const row of r.value) {
            const show = row?.show
            if (!show || seenIds.has(String(show.id))) continue
            seenIds.add(String(show.id))
            results.push(tvmazeToItem(show))
          }
        }
      }
      // Also include local catalog matches so movies/search always returns something useful.
      const local = all.filter(i => i.title.toLowerCase().includes(term.toLowerCase()))
      for (const it of local) {
        if (!results.find(r => r.title.toLowerCase() === it.title.toLowerCase() && r.type === it.type)) {
          results.push(it)
        }
      }
      // dedupe by title+year+type
      const seen = new Set<string>()
      const deduped = results.filter(r => {
        const k = `${r.type}-${r.title.toLowerCase()}-${r.year}`
        if (seen.has(k)) return false
        seen.add(k); return true
      })
      setSearchResults(deduped)
      if (deduped.length === 0) setSearchError('No results found. Try a different title.')
    } catch (e:any) {
      setSearchError('Could not connect to search right now. Please check your connection and try again.')
    } finally {
      setSearching(false)
    }
  }

  const onSearchSubmit = (e: React.FormEvent) => { e.preventDefault(); runSearch(searchInput) }

  const playItem = (item: Item) => { setSelected(null); setPlaying(item) }
  const openItem = (item: Item) => setSelected(item)

  const connectionLabel = source === 'live' ? 'Live content connected' : source === 'mixed' ? 'Partially connected' : 'Using backup content'
  const connectionClass = source === 'live' ? '' : source === 'mixed' ? 'warn' : 'error'

  return (
    <div className={`app ${compactCards ? 'compact' : ''}`}>
      <header className={`header ${scrolled ? 'solid' : ''}`}>
        <div className="header-inner">
          <button className="mobile-menu-btn icon-btn" aria-label="Expand" aria-expanded={mobileNav} aria-haspopup="menu" onClick={()=>{setMobileNav(v=>!v); setMobileSearch(false); setSortOpen(false); setSettingsOpen(false)}}>
            <Menu size={22} />
          </button>
          <a className="brand" href="#" onClick={(e)=>{e.preventDefault(); go('home')}}>
            <div className="brand-mark">1</div>
            <div className="brand-name">1<span>Flow</span></div>
          </a>
          <nav className="nav" aria-label="Main navigation">
            <button className={`nav-btn ${view==='home'?'active':''}`} onClick={()=>go('home')}>Home</button>
            <button className={`nav-btn ${view==='movies'?'active':''}`} onClick={()=>go('movies')}>Movies</button>
            <button className={`nav-btn ${view==='tv'?'active':''}`} onClick={()=>go('tv')}>TV Shows</button>
            <button className={`nav-btn ${view==='search'?'active':''}`} onClick={openSearch}>Search</button>
          </nav>
          <div className="header-actions">
            <form className="search-pill desktop" onSubmit={onSearchSubmit} role="search">
              <Search size={17} color="#b8b8c2" />
              <input
                value={searchInput}
                onChange={(e)=>setSearchInput(e.target.value)}
                placeholder="Search movies & TV..."
                aria-label="Search movies and TV shows"
              />
            </form>
            <div className="settings-wrap">
              <button className="icon-btn" aria-label="Settings" aria-haspopup="menu" aria-expanded={settingsOpen} onClick={()=>{setSettingsOpen(v=>!v); setSortOpen(false)}}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
              </button>
              {settingsOpen && (
                <div className="menu-popover" role="menu" aria-label="Settings">
                  <div className="menu-title">Settings</div>
                  <button role="menuitemcheckbox" aria-checked={autoplayHero} className="menu-item" onClick={()=>setAutoplayHero(v=>!v)}>
                    <span>Auto-rotate featured</span>
                    <span className={`toggle-pill ${autoplayHero?'on':''}`}>{autoplayHero?'On':'Off'}</span>
                  </button>
                  <button role="menuitemcheckbox" aria-checked={compactCards} className="menu-item" onClick={()=>setCompactCards(v=>!v)}>
                    <span>Compact cards</span>
                    <span className={`toggle-pill ${compactCards?'on':''}`}>{compactCards?'On':'Off'}</span>
                  </button>
                  <button role="menuitem" className="menu-item" onClick={()=>{setGenreFilter('All'); setSortBy('featured'); setSettingsOpen(false)}}>
                    <span>Reset filters</span>
                  </button>
                </div>
              )}
            </div>
            <button className="icon-btn mobile-search-btn" aria-label="Search" onClick={()=>{setMobileSearch(v=>!v); setMobileNav(false); setView('search')}}>
              <Search size={20} />
            </button>
          </div>
        </div>
        <div className={`mobile-nav ${mobileNav ? 'open' : ''}`}>
          <button className={`nav-btn ${view==='home'?'active':''}`} onClick={()=>go('home')}><Home size={16} style={{verticalAlign:'-2px', marginRight:10}}/>Home</button>
          <button className={`nav-btn ${view==='movies'?'active':''}`} onClick={()=>go('movies')}><Film size={16} style={{verticalAlign:'-2px', marginRight:10}}/>Movies</button>
          <button className={`nav-btn ${view==='tv'?'active':''}`} onClick={()=>go('tv')}><Tv size={16} style={{verticalAlign:'-2px', marginRight:10}}/>TV Shows</button>
          <button className={`nav-btn ${view==='search'?'active':''}`} onClick={openSearch}><Search size={16} style={{verticalAlign:'-2px', marginRight:10}}/>Search</button>
        </div>
        <div className={`mobile-search ${mobileSearch ? 'open' : ''}`}>
          <form className="search-pill" onSubmit={(e)=>{onSearchSubmit(e); setMobileSearch(false)}} role="search">
            <Search size={17} color="#b8b8c2" />
            <input value={searchInput} onChange={(e)=>setSearchInput(e.target.value)} placeholder="Search movies & TV..." aria-label="Search" />
          </form>
        </div>
      </header>

      {view === 'search' ? (
        <main className="search-panel">
          <div className="container">
            <form className="search-bar" onSubmit={onSearchSubmit} role="search">
              <Search size={22} color="#b8b8c2" />
              <input
                id="search-input"
                value={searchInput}
                onChange={(e)=>setSearchInput(e.target.value)}
                placeholder="Search for movies, TV shows..."
                aria-label="Search for movies and TV shows"
              />
              {searchInput && <button type="button" className="icon-btn" onClick={()=>{setSearchInput(''); setQuery(''); setSearchResults([]); setSearchError('')}} aria-label="Clear search"><X size={18} /></button>}
              <button type="submit" className="btn btn-primary" style={{minHeight:44, padding:'0 18px'}}>Search</button>
            </form>

            {searching && (
              <div className="empty-state">
                <Loader2 size={28} style={{margin:'0 auto 12px', display:'block'}} />
                <h3>Searching…</h3>
                <p>Connecting to content sources.</p>
              </div>
            )}

            {!searching && query && <div className="results-meta">{searchResults.length} result{searchResults.length===1?'':'s'} for “{query}”</div>}
            {!searching && searchError && searchResults.length === 0 && (
              <div className="empty-state">
                <h3>Nothing to show</h3>
                <p>{searchError}</p>
              </div>
            )}
            {!searching && !query && (
              <div className="empty-state">
                <h3>Find something to watch</h3>
                <p>Search by title to browse movies and TV shows. Results come from live catalog sources.</p>
              </div>
            )}
            {!searching && searchResults.length > 0 && (
              <div className="search-results-grid">
                {searchResults.map(item => <Poster key={`${item.id}-${item.title}`} item={item} onOpen={openItem} />)}
              </div>
            )}
          </div>
        </main>
      ) : (
        <>
          {view === 'home' && hero && (
            <section className="hero" aria-label="Featured">
              <div className="hero-bg">
                {hero.backdrop ? <img src={hero.backdrop} alt="" /> : <div className="hero-fallback" />}
              </div>
              <div className="hero-overlay" />
              <div className="hero-content">
                <div className="hero-badge"><TrendingUp size={14} /> Featured {hero.type === 'movie' ? 'Movie' : 'Series'}</div>
                <h1 className="hero-title">{hero.title}</h1>
                <div className="hero-meta">
                  <span className="rating"><Star size={15} fill="currentColor" /> {hero.rating}</span>
                  <span className="dot" />
                  <span>{hero.year}</span>
                  <span className="dot" />
                  <span>{hero.genres.slice(0,2).join(', ') || (hero.type === 'movie' ? 'Movie' : 'TV Series')}</span>
                </div>
                <div className="hero-desc-wrap">
                  <p className={`hero-desc ${descExpanded ? 'expanded' : ''}`}>{hero.summary}</p>
                  <button className="read-more-btn" aria-expanded={descExpanded} aria-controls="hero-desc-text" onClick={() => setDescExpanded(v=>!v)}>
                    {descExpanded ? 'Show less' : 'Read more'}
                  </button>
                </div>
                <div className="hero-actions">
                  <button className="btn btn-primary" onClick={() => playItem(hero)}><Play size={18} fill="currentColor" /> Play</button>
                  <button className="btn btn-secondary" onClick={() => openItem(hero)}><Info size={18} /> More info</button>
                </div>
                <div className="hero-dots" aria-label="Featured items">
                  {heroItems.map((_, i) => (
                    <button key={i} className={`hero-dot ${i === (heroIndex % heroItems.length) ? 'active' : ''}`} aria-label={`Show featured item ${i+1}`} onClick={()=>setHeroIndex(i)} />
                  ))}
                </div>
              </div>
            </section>
          )}

          <div className="page-layout">
          <main className={`content ${view !== 'home' ? 'search-panel' : ''}`} style={view !== 'home' ? {paddingTop: 100} : undefined}>
            <div className="container" style={{marginBottom: 10}}>
              {view !== 'home' && (
                <div className="section-header" style={{marginBottom: 10}}>
                  <div className="section-title-wrap">
                    <div className="section-bar" />
                    <div>
                      <h1 className="section-title browse-title">{view === 'movies' ? 'Movies' : 'TV Shows'}</h1>
                      <div className="section-sub">Browse {view === 'movies' ? 'movies' : 'TV shows'} and play instantly.</div>
                    </div>
                  </div>
                </div>
              )}
              <div className="browse-toolbar">
                <div className="filters" aria-label="Genre filters">
                  {genres.map(g => (
                    <button key={g} className={`filter-chip ${genreFilter===g?'active':''}`} onClick={()=>setGenreFilter(g)}>{g}</button>
                  ))}
                </div>
                <div className="sort-wrap sort-wrap-main">
                  <button className="sort-btn" aria-haspopup="menu" aria-expanded={sortOpen} aria-controls="sort-menu-main" aria-label="Sort by" onClick={()=>{setSortOpen(v=>!v); setSortOpenSide(false); setSettingsOpen(false)}}>
                    <span className="sort-btn-label">Sort by</span>
                    <span className="sort-btn-value">{sortBy === 'featured' ? 'Featured' : sortBy === 'rating' ? 'Top rated' : sortBy === 'year' ? 'Newest' : 'Title'}</span>
                    <ChevronRight size={16} style={{transform: sortOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition:'transform .15s ease', marginLeft: 2}} />
                  </button>
                  {sortOpen && (
                    <div id="sort-menu-main" className="menu-popover sort-menu" role="menu" aria-label="Sort by">
                      {([['featured','Featured'],['rating','Top rated'],['year','Newest'],['title','Title']] as const).map(([val,label]) => (
                        <button key={val} role="menuitemradio" aria-checked={sortBy===val} className={`menu-item ${sortBy===val?'active':''}`} onClick={()=>{setSortBy(val); setSortOpen(false)}}>
                          <span>{label}</span>
                          {sortBy===val && <span className="menu-check">✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {error && view === 'home' && (
              <div className="container" style={{marginBottom: 8}}>
                <div style={{display:'flex',alignItems:'center',gap:10,padding:'12px 14px',borderRadius:10,background:'rgba(245,197,24,.08)',border:'1px solid rgba(245,197,24,.2)',color:'#f3dea0',fontSize:14}}>
                  <WifiOff size={16} />
                  <span>{error}</span>
                </div>
              </div>
            )}

            {loading ? (
              <>
                <SkeletonRow title="Trending Now" />
                <SkeletonRow title="Popular TV Shows" />
              </>
            ) : (
              <>
                {(view === 'home' || view === 'movies') && (
                  <Row
                    title={view === 'movies' ? 'All Movies' : 'Trending Movies'}
                    subtitle={view === 'home' ? 'Popular picks you can play right now' : undefined}
                    items={filteredMovies}
                    onOpen={openItem}
                  />
                )}
                {(view === 'home' || view === 'tv') && (
                  <Row
                    title={view === 'tv' ? 'All TV Shows' : 'Popular TV Shows'}
                    subtitle={view === 'home' ? 'Binge-worthy series across genres' : undefined}
                    items={filteredShows}
                    onOpen={openItem}
                  />
                )}
                {view === 'home' && movies.length > 6 && (
                  <Row title="Action & Adventure" subtitle="High-energy picks" items={movies.slice(4, 12).concat(movies.slice(0,2))} onOpen={openItem} />
                )}
                {view === 'home' && shows.length > 6 && (
                  <Row title="Top Rated Series" subtitle="Highly rated by viewers" items={[...shows].sort((a,b)=>(parseFloat(b.rating)||0)-(parseFloat(a.rating)||0)).slice(0,12)} onOpen={openItem} />
                )}
              </>
            )}
          </main>
          <aside className="side-panel" aria-label="Quick picks">
            <div className="side-card">
              <div className="side-card-head">
                <h3 className="side-title">Top picks</h3>
                <div className="sort-wrap sort-wrap-side">
                  <button className="sort-btn sort-btn-compact" aria-haspopup="menu" aria-expanded={sortOpenSide} aria-controls="sort-menu-side" aria-label="Sort by" onClick={()=>{setSortOpenSide(v=>!v); setSortOpen(false); setSettingsOpen(false)}}>
                    <span className="sort-btn-label">Sort by</span>
                    <ChevronRight size={14} style={{transform: sortOpenSide ? 'rotate(90deg)' : 'rotate(0deg)', transition:'transform .15s ease'}} />
                  </button>
                  {sortOpenSide && (
                    <div id="sort-menu-side" className="menu-popover sort-menu" role="menu" aria-label="Sort by">
                      {([['featured','Featured'],['rating','Top rated'],['year','Newest'],['title','Title']] as const).map(([val,label]) => (
                        <button key={val} role="menuitemradio" aria-checked={sortBy===val} className={`menu-item ${sortBy===val?'active':''}`} onClick={()=>{setSortBy(val); setSortOpenSide(false)}}>
                          <span>{label}</span>
                          {sortBy===val && <span className="menu-check">✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <ul className="side-list">
                {(view === 'tv' ? filteredShows : filteredMovies).slice(0, 6).map(item => (
                  <li key={`side-${item.id}`}>
                    <button className="side-item" onClick={() => openItem(item)}>
                      <span className="side-rank"><Star size={11} fill="currentColor" /> {item.rating}</span>
                      <span className="side-item-title">{item.title}</span>
                      <span className="side-item-meta">{item.year}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="side-card">
              <div className="side-card-head">
                <h3 className="side-title">Genres</h3>
                <button className="side-note side-action" onClick={() => { setGenreFilter('All'); setSortBy('featured'); }}>Reset</button>
              </div>
              <div className="side-tags">
                {genres.slice(0, 8).map(g => (
                  <button key={`sg-${g}`} className={`filter-chip ${genreFilter===g?'active':''}`} onClick={()=>setGenreFilter(g)}>{g}</button>
                ))}
              </div>
            </div>
            <div className="side-card side-card-muted">
              <h3 className="side-title">Connection</h3>
              <p className="side-text"><span className={`status-dot ${connectionClass}`} /> {connectionLabel}</p>
              <p className="side-text small">If playback fails, switch servers in the player.</p>
            </div>
          </aside>
          </div>
        </>
      )}

      <footer className="footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <div className="brand" style={{marginBottom:10}}>
              <div className="brand-mark">1</div>
              <div className="brand-name">1<span>Flow</span></div>
            </div>
            <p>Your streaming destination for movies and TV shows. Browse, search, and play with multiple server options.</p>
          </div>
          <div className="footer-cols">
            <div className="footer-col">
              <h4>Browse</h4>
              <ul>
                <li><button onClick={()=>go('home')}>Home</button></li>
                <li><button onClick={()=>go('movies')}>Movies</button></li>
                <li><button onClick={()=>go('tv')}>TV Shows</button></li>
                <li><button onClick={openSearch}>Search</button></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Status</h4>
              <ul>
                <li><span className="status-pill"><span className={`status-dot ${connectionClass}`} />{connectionLabel}</span></li>
                <li><span className="status-pill"><Wifi size={14} /> Player servers: multi-source</span></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Info</h4>
              <ul>
                <li><span>Built as a fresh 1Flow remake</span></li>
                <li><span>Content data: TVMaze / IMDb suggestions</span></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} 1Flow. All rights reserved.</span>
          <span>Made for streaming discovery.</span>
        </div>
      </footer>

      {selected && <DetailsModal item={selected} onClose={()=>setSelected(null)} onPlay={playItem} />}
      {playing && <Player item={playing} onClose={()=>setPlaying(null)} />}
    </div>
  )
}

