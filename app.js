const ANILIST_API = "https://graphql.anilist.co";
let animeList = [];
let currentGenre = "all";
let watchlist = [];
try {
  const stored = JSON.parse(localStorage.getItem("animeverse-watchlist") || "[]");
  watchlist = Array.isArray(stored) ? stored.filter(Number.isFinite).slice(0, 500) : [];
} catch (_) {
  watchlist = [];
}
const grid = document.getElementById("animeGrid");
const watchGrid = document.getElementById("watchlistGrid");
const statusText = document.getElementById("statusText");

function escapeHTML(value="") {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2400);
}
function poster(item) {
  const candidate = item.coverImage?.extraLarge || item.coverImage?.large || "";
  try {
    const url = new URL(candidate);
    if (url.protocol === "https:" && (url.hostname === "s4.anilist.co" || url.hostname.endsWith(".anilist.co"))) return url.href;
  } catch (_) {}
  return "https://placehold.co/400x600/211431/ff78c8?text=Anime";
}
function card(item) {
  const saved = watchlist.includes(item.mal_id);
  return `<article class="anime-card" data-id="${item.mal_id}">
    <div class="poster-wrap"><img loading="lazy" src="${escapeHTML(poster(item))}" alt="${escapeHTML(item.title)}">
      <span class="score">★ ${item.score || "N/A"}</span>
      <button class="save-btn ${saved ? "saved" : ""}" data-save="${item.mal_id}" aria-label="Save to watchlist">${saved ? "♥" : "♡"}</button>
    </div>
    <div class="card-info"><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML((item.type || "Anime") + " • " + (item.year || "Year unknown"))}</p></div>
  </article>`;
}
function render(items) {
  grid.innerHTML = items.length ? items.map(card).join("") : '<p class="empty-state">No anime found. Try another title or genre.</p>';
  statusText.textContent = `Showing ${items.length} anime`;
}
async function aniListRequest(query, variables={}) {
  const response = await fetch(ANILIST_API, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ query, variables })
  });
  if (!response.ok) throw new Error("Anime catalogue request failed");
  const result = await response.json();
  if (result.errors) throw new Error("AniList API returned an error");
  return result.data;
}
const MEDIA_FIELDS = `id idMal title { romaji english native } coverImage { large extraLarge } averageScore episodes status genres seasonYear format description`;
function normalize(media) {
  return {
    mal_id: media.id,
    title: media.title?.english || media.title?.romaji || media.title?.native || "Untitled Anime",
    coverImage: media.coverImage,
    score: media.averageScore ? (media.averageScore / 10).toFixed(1) : null,
    type: media.format || "Anime",
    year: media.seasonYear,
    genres: (media.genres || []).map(name => ({name})),
    episodes: media.episodes,
    status: media.status || "Unknown",
    synopsis: media.description ? media.description.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&") : "Synopsis is not available."
  };
}
async function loadTop() {
  grid.innerHTML = '<div class="loading">Loading anime catalogue...</div>';
  const query = `query { Page(page: 1, perPage: 20) { media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { ${MEDIA_FIELDS} } } }`;
  try {
    const data = await aniListRequest(query);
    animeList = (data.Page.media || []).map(normalize);
    applyGenre();
  } catch (error) {
    grid.innerHTML = '<p class="empty-state">Could not load anime. Check your internet connection and refresh.</p>';
    statusText.textContent = "Anime catalogue is temporarily unavailable.";
  }
}
async function searchAnime(queryText) {
  if (!queryText.trim()) return loadTop();
  grid.innerHTML = '<div class="loading">Searching anime...</div>';
  const query = `query ($search: String) { Page(page: 1, perPage: 20) { media(type: ANIME, search: $search, isAdult: false, sort: SEARCH_MATCH) { ${MEDIA_FIELDS} } } }`;
  try {
    const data = await aniListRequest(query, {search: queryText});
    animeList = (data.Page.media || []).map(normalize); applyGenre();
  } catch { grid.innerHTML = '<p class="empty-state">Search failed. Please try again.</p>'; }
}
function applyGenre() {
  if (currentGenre === "all") return render(animeList);
  const filtered = animeList.filter(a => (a.genres || []).some(g => g.name.toLowerCase() === currentGenre.toLowerCase()));
  render(filtered);
}
function saveToggle(id) {
  watchlist = watchlist.includes(id) ? watchlist.filter(x => x !== id) : [...watchlist, id];
  localStorage.setItem("animeverse-watchlist", JSON.stringify(watchlist));
  render(animeList); renderWatchlist();
  toast(watchlist.includes(id) ? "Added to your watchlist" : "Removed from your watchlist");
}
async function openDetails(id) {
  let item = animeList.find(a => a.mal_id === id);
  const query = `query ($id: Int) { Media(id: $id, type: ANIME) { ${MEDIA_FIELDS} } }`;
  try {
    const data = await aniListRequest(query, {id});
    if (data.Media) item = normalize(data.Media);
  } catch {}
  if (!item) return;
  const genres = (item.genres || []).map(g => g.name).join(", ") || "Not listed";
  const episodes = Math.min(item.episodes || 12, 24);
  const epButtons = Array.from({length:episodes},(_,i)=>`<button class="episode-btn" data-episode="${i+1}" data-anime="${item.mal_id}">Episode ${i+1}</button>`).join("");
  document.getElementById("detailContent").innerHTML = `<div class="detail-layout">
    <img src="${poster(item)}" alt="${escapeHTML(item.title)}">
    <div><p class="eyebrow">ANIME DETAILS</p><h2>${escapeHTML(item.title)}</h2>
    <p class="meta">★ ${item.score || "N/A"} &nbsp; • &nbsp; ${escapeHTML(item.status || "Status unknown")} &nbsp; • &nbsp; ${item.episodes || "?"} episodes</p>
    <p>${escapeHTML(item.synopsis || "Synopsis is not available.")}</p><p><b>Genres:</b> ${escapeHTML(genres)}</p>
    <button class="primary-btn" data-episode="1" data-anime="${item.mal_id}">Watch episode 1 ↗</button>
    </div></div><h3>Episodes</h3><div class="episode-list">${epButtons || '<p>Episode information unavailable.</p>'}</div>`;
  document.getElementById("detailModal").classList.add("open");
}
function playEpisode(animeId, episode) {
  const source = window.ANIME_PROVIDERS?.[String(animeId)]?.[episode];
  const content = document.getElementById("playerContent");
  let safeSource = "";
  try {
    const parsedSource = new URL(source || "");
    if (parsedSource.protocol === "https:" && !parsedSource.username && !parsedSource.password) safeSource = parsedSource.href;
  } catch (_) {}
  if (safeSource) {
    content.innerHTML = `<p class="eyebrow">NOW PLAYING</p><h2>Episode ${episode}</h2><div class="player-frame"><iframe src="${escapeHTML(safeSource)}" title="Authorized anime video player" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><p class="status">Playback is provided by your configured authorized source.</p>`;
  } else {
    content.innerHTML = `<p class="eyebrow">VIDEO SOURCE NOT CONNECTED</p><h2>Episode ${episode}</h2><div class="player-frame"><div class="player-placeholder"><div><strong>Connect an authorized video source</strong>This anime is available in the catalogue, but no licensed embed URL has been configured for this episode.<br><br>Add the provider's approved HTTPS embed URL to <code>providers.js</code> using AniList anime ID <b>${animeId}</b> and episode <b>${episode}</b>.</div></div></div>`;
  }
  document.getElementById("detailModal").classList.remove("open");
  document.getElementById("playerModal").classList.add("open");
}
function renderWatchlist() {
  const saved = watchlist.map(id => animeList.find(a => a.mal_id === id)).filter(Boolean);
  watchGrid.innerHTML = saved.length ? saved.map(card).join("") : '<p class="empty-state">Your watchlist is empty. Add anime using the ♡ button.</p>';
}
document.addEventListener("click", e => {
  const save = e.target.closest("[data-save]");
  if (save) { e.stopPropagation(); saveToggle(Number(save.dataset.save)); return; }
  const episode = e.target.closest("[data-episode]");
  if (episode) { playEpisode(episode.dataset.anime, Number(episode.dataset.episode)); return; }
  const anime = e.target.closest(".anime-card");
  if (anime) openDetails(Number(anime.dataset.id));
  const close = e.target.closest("[data-close]");
  if (close) document.getElementById(close.dataset.close).classList.remove("open");
});
document.querySelectorAll(".modal-backdrop").forEach(m => m.addEventListener("click",e=>{if(e.target===m)m.classList.remove("open")}));
document.querySelectorAll(".chip").forEach(chip => chip.addEventListener("click",()=>{
  document.querySelectorAll(".chip").forEach(c=>c.classList.remove("active"));
  chip.classList.add("active"); currentGenre=chip.dataset.genre; applyGenre();
}));
document.getElementById("searchBtn").addEventListener("click",()=>searchAnime(document.getElementById("searchInput").value));
document.getElementById("searchInput").addEventListener("keydown",e=>{if(e.key==="Enter")searchAnime(e.target.value)});
document.getElementById("refreshBtn").addEventListener("click",loadTop);
document.getElementById("exploreBtn").addEventListener("click",()=>document.getElementById("trending").scrollIntoView({behavior:"smooth"}));
document.getElementById("searchToggle").addEventListener("click",()=>{document.getElementById("searchInput").focus();document.getElementById("searchPanel").scrollIntoView({behavior:"smooth"})});
document.getElementById("providerInfo").addEventListener("click",()=>toast("Provider embed URLs go in providers.js. Never paste API secrets into this file."));
loadTop();
renderWatchlist();

// Graceful image fallback without inline HTML event handlers (works with a strict CSP).
document.addEventListener("error", event => {
  const img = event.target;
  if (img && img.tagName === "IMG" && !img.dataset.fallback) {
    img.dataset.fallback = "1";
    img.src = "https://placehold.co/400x600/211431/ff78c8?text=Anime";
  }
}, true);
