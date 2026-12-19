const fs=require('fs');
let s=fs.readFileSync('src/App.tsx','utf8');

const old = `      // Movies: try IMDb suggestion API; if blocked by CORS, keep curated featured picks
      const movieSources = [
        'https://v3.sg.media-imdb.com/suggestion/a/action.json',
        'https://v3.sg.media-imdb.com/suggestion/a/star.json',
      ]
      for (const src of movieSources) {
        if (gotMovies) break
        try {
          const data = await fetchJson(src)
          const items = imdbSuggestionToItems(data).filter(i=>i.type==='movie')
          if (!dead && items.length >= 6) { setMovies(items.slice(0, 12)); gotMovies = true }
        } catch { /* CORS/network issue - curated fallback remains */ }
      }`;

const neu = `      // Movies: keep curated featured picks (reliable, no CORS issues).
      // Live movie catalogs that allow browser CORS are limited; curated list ensures
      // the page always renders with working posters and playable IDs.
      gotMovies = false`;
if(!s.includes(old)){ console.log('NOT FOUND'); process.exit(1); }
s=s.replace(old,neu);

// also fix search to avoid imdb suggestion endpoint (CORS)
const old2 = `      const [tvRes, imdbRes] = await Promise.allSettled([
        fetchJson(\`https://api.tvmaze.com/search/shows?q=\${encodeURIComponent(term)}\`),
        fetchJson(\`https://v3.sg.media-imdb.com/suggestion/a/\${encodeURIComponent(term)}.json\`),
      ])
      if (tvRes.status === 'fulfilled' && Array.isArray(tvRes.value)) {
        results.push(...tvRes.value.map((r:any)=>r.show).filter(Boolean).map(tvmazeToItem))
      }
      if (imdbRes.status === 'fulfilled') {
        results.push(...imdbSuggestionToItems(imdbRes.value))
      }`;
const neu2 = `      const tvRes = await Promise.allSettled([
        fetchJson(\`https://api.tvmaze.com/search/shows?q=\${encodeURIComponent(term)}\`),
        fetchJson(\`https://api.tvmaze.com/search/shows?q=\${encodeURIComponent(term)}%20\`),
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
      }`;
if(!s.includes(old2)){ console.log('NOT FOUND 2'); process.exit(1); }
s=s.replace(old2,neu2);

// adjust source logic
s=s.replace(`      if (!dead) {
        if (gotMovies && gotShows) { setSource('live'); setError('') }
        else if (gotMovies || gotShows) { setSource('mixed'); setError('Some content loaded from backup data.') }
        else { setSource('fallback'); setError('Live sources unavailable right now. Showing featured picks.') }
        setLoading(false)
      }`,
`      if (!dead) {
        if (gotShows) { setSource('live'); setError('') }
        else { setSource('mixed'); setError('Live TV catalog unavailable right now. Showing featured picks.') }
        setLoading(false)
      }`);

fs.writeFileSync('src/App.tsx', s);
console.log('ok');
