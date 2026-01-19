# 🎬 Bilibili Donghua Streaming API

**Pure backend API for streaming Chinese anime (Donghua) from Bilibili.**

No UI, no frontend - just clean JSON APIs ready for your streaming site.

---

## 🚀 Quick Start

```bash
# 1. Install Supabase CLI
npm install -g supabase

# 2. Login
supabase login

# 3. Deploy
cd anicrew
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy

# 4. Test
curl "https://YOUR_PROJECT.supabase.co/functions/v1/donghua-popular"
```

**Full deployment guide:** See `DEPLOYMENT.md`

---

## 📡 API Endpoints

### Donghua Discovery
```
GET /donghua-popular       → Popular Donghua list
GET /donghua-recent        → Recent episode updates
GET /donghua-search?q=     → Search Donghua only
```

### Content Details
```
GET /anime/:id             → Donghua metadata
GET /episodes/:animeId     → Episode list
```

### Streaming
```
GET /stream/:episodeId     → Get stream URLs (HLS/DASH)
GET /download/:episodeId   → Get download URL
```

### General Search
```
GET /search?q=             → Search all anime/donghua
```

---

## 💡 Usage Example

```javascript
// Get popular Donghua
const res = await fetch('YOUR_API_URL/donghua-popular');
const data = await res.json();
// Returns: { results: [{ id, title, cover, type }] }

// Get stream URL
const stream = await fetch('YOUR_API_URL/stream/332547');
const { streams, headers } = await stream.json();
// Use streams[0].url with HLS.js in your video player
```

---

## 🎯 Features

✅ **Donghua-specific** - Filters Chinese anime only
✅ **Real-time data** - Fresh from Bilibili APIs
✅ **Multi-quality** - 1080p, 720p, 480p, 360p
✅ **HLS/DASH support** - Compatible with all players
✅ **Retry logic** - 3 retries with exponential backoff
✅ **CORS enabled** - Use from any frontend
✅ **No rate limits** - 500K requests/month (free tier)

---

## 📁 Files Created

```
anicrew/supabase/functions/
├── _shared/              (4 files - utilities)
├── _extractors/bilibili/ (7 files - extraction logic)
│   ├── stream.ts         ← Core streaming logic
│   ├── popular.ts        ← New: Popular Donghua
│   ├── recent.ts         ← New: Recent episodes
│   └── ...
├── donghua-popular/      ← New endpoint
├── donghua-recent/       ← New endpoint
├── donghua-search/       ← New endpoint
└── [5 other endpoints]

anicrew/
├── api-test.html         ← Test page (open in browser)
├── DEPLOYMENT.md         ← Full deployment guide
└── README-DONGHUA-API.md ← This file
```

---

## 🧪 Testing

### Browser Test
1. Open `api-test.html` in browser
2. Update API URL to your Supabase URL
3. Click buttons to test endpoints
4. See JSON responses in real-time

### Command Line Test
```bash
export API="https://YOUR_PROJECT.supabase.co/functions/v1"

# Popular Donghua
curl "$API/donghua-popular"

# Search
curl "$API/donghua-search?q=斗罗大陆"

# Stream URLs
curl "$API/stream/332547"
```

---

## 🎥 Streaming in Your Frontend

### With HLS.js (Recommended)

```html
<video id="video" controls></video>
<script src="https://cdn.jsdelivr.net/npm/hls.js@latest"></script>
<script>
  // Get stream URL from API
  fetch('YOUR_API/stream/332547')
    .then(r => r.json())
    .then(data => {
      const video = document.getElementById('video');
      const hls = new Hls();
      hls.loadSource(data.streams[0].url);
      hls.attachMedia(video);
    });
</script>
```

### With Video.js

```javascript
import videojs from 'video.js';

const player = videojs('my-video');
const streamUrl = await getStreamUrl(episodeId);
player.src({ src: streamUrl, type: 'application/x-mpegURL' });
```

---

## 🔧 Integration with Your Site

```javascript
// lib/donghua-api.js
const API_BASE = process.env.NEXT_PUBLIC_SUPABASE_URL;

export const donghuaAPI = {
  // Discovery
  getPopular: () =>
    fetch(`${API_BASE}/donghua-popular`).then(r => r.json()),

  getRecent: () =>
    fetch(`${API_BASE}/donghua-recent`).then(r => r.json()),

  search: (query) =>
    fetch(`${API_BASE}/donghua-search?q=${query}`).then(r => r.json()),

  // Content
  getDetails: (id) =>
    fetch(`${API_BASE}/anime/${id}`).then(r => r.json()),

  getEpisodes: (animeId) =>
    fetch(`${API_BASE}/episodes/${animeId}`).then(r => r.json()),

  // Streaming
  getStream: (episodeId) =>
    fetch(`${API_BASE}/stream/${episodeId}`).then(r => r.json()),
};

// Usage in React component
function DonghuaPage() {
  const [popular, setPopular] = useState([]);

  useEffect(() => {
    donghuaAPI.getPopular().then(data => {
      setPopular(data.results);
    });
  }, []);

  return (
    <div>
      {popular.map(item => (
        <DonghuaCard key={item.id} {...item} />
      ))}
    </div>
  );
}
```

---

## 📊 API Response Formats

### Popular/Search Response
```json
{
  "results": [
    {
      "id": "28229",
      "title": "斗罗大陆",
      "cover": "https://...",
      "type": "donghua"
    }
  ]
}
```

### Stream Response
```json
{
  "streams": [
    { "quality": "1080p", "type": "hls", "url": "https://..." },
    { "quality": "720p", "type": "hls", "url": "https://..." }
  ],
  "headers": {
    "Referer": "https://www.bilibili.com",
    "User-Agent": "Mozilla/5.0..."
  }
}
```

### Episodes Response
```json
{
  "episodes": [
    { "episodeId": "332547", "number": 1, "title": "Episode 1" }
  ]
}
```

---

## ⚠️ Important Notes

### Stream URLs
- URLs are **temporary** (expire after some time)
- **Don't cache** stream URLs - cache episode lists instead
- Fetch stream URL when user clicks play

### Headers
- Some streams require `Referer` header
- API returns required headers in response
- Use them when requesting video segments

### Subtitles
- API extracts video URLs only
- Subtitles handled separately in your frontend
- Bilibili API has subtitle endpoints (not implemented yet)

### Legal
- For **educational/personal** use only
- **Don't use for commercial** streaming without licensing
- Respect copyright laws in your region

---

## 🐛 Troubleshooting

**"Episode not found"**
- Use search API to find valid episode IDs
- IDs may expire or get removed

**"Region blocked"**
- Content is geo-restricted
- Try different Donghua titles

**"No streams available"**
- Episode may require Bilibili account
- Try free/public episodes first

**CORS errors**
- Already handled in API
- Check browser console for details

---

## 📈 Next Steps

### Want Subtitles API?
I can add subtitle extraction endpoints:
- `GET /subtitles/:episodeId` - Get subtitle tracks
- Returns Chinese + available translations

### Want Database Caching?
Add Supabase database to cache:
- Popular Donghua
- Episode metadata
- Search results

### Want Admin Panel?
Add CRUD endpoints to manage:
- Featured content
- Trending overrides
- Custom playlists

**Let me know what you need!**

---

## 💬 Support

- Check `DEPLOYMENT.md` for detailed setup
- View function logs: `supabase functions logs stream`
- Test with `api-test.html` before integrating

---

## ✅ Ready to Deploy!

```bash
cd anicrew
supabase functions deploy
```

**Your Donghua streaming API will be live in ~2 minutes!** 🚀
