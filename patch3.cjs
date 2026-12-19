const fs=require('fs');
let s=fs.readFileSync('src/App.tsx','utf8');
// remove unused imdbSuggestionToItems
const start = s.indexOf("const imdbSuggestionToItems = (data: any): Item[] => {");
const end = s.indexOf("async function fetchJson", start);
if(start>0 && end>start) s = s.slice(0,start) + s.slice(end);
// fix gotMovies/setMovies unused
s = s.replace("  const [movies, setMovies] = useState<Item[]>(FALLBACK_MOVIES)", "  const [movies] = useState<Item[]>(FALLBACK_MOVIES)");
s = s.replace("      let gotMovies = false\n      let gotShows = false", "      let gotShows = false");
s = s.replace("      // Movies: keep curated featured picks (reliable, no CORS issues).\n      // Live movie catalogs that allow browser CORS are limited; curated list ensures\n      // the page always renders with working posters and playable IDs.\n      gotMovies = false", "      // Movies: curated featured picks (reliable, no CORS issues).");
fs.writeFileSync('src/App.tsx', s);
console.log('ok');
