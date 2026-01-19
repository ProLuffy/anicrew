# 🚀 Bilibili Donghua API - Deployment Guide

## ✅ API Endpoints Ready

### Donghua-Specific Endpoints
- `GET /donghua-popular` - Get popular Donghua list
- `GET /donghua-recent` - Get recent Donghua episodes
- `GET /donghua-search?q=query` - Search Donghua only

### General Endpoints
- `GET /search?q=query` - Search all anime/donghua
- `GET /anime/:id` - Get anime/donghua metadata
- `GET /episodes/:animeId` - Get episode list
- `GET /stream/:episodeId` - Get streaming URLs (HLS/DASH)
- `GET /download/:episodeId` - Get download URL

---

## 📦 Step 1: Install Supabase CLI

```bash
# Install globally
npm install -g supabase

# Or using Homebrew (Mac)
brew install supabase/tap/supabase

# Verify installation
supabase --version
```

---

## 🔐 Step 2: Login to Supabase

```bash
# Login (opens browser)
supabase login

# You'll be redirected to Supabase dashboard to authorize
```

---

## 🏗️ Step 3: Setup Project

### Option A: Link Existing Project

```bash
cd /workspace/cmklihhtn00o3ilsd2am55c4v/anicrew

# Link to your project
supabase link --project-ref YOUR_PROJECT_REF

# Get project ref from: https://supabase.com/dashboard/project/_/settings/general
```

### Option B: Create New Project

1. Go to https://supabase.com/dashboard
2. Click "New Project"
3. Fill details:
   - **Name:** donghua-api
   - **Database Password:** (save this)
   - **Region:** Choose closest to your users
4. Wait for setup (~2 minutes)
5. Copy **Project Reference ID**

---

## 🚀 Step 4: Deploy Functions

```bash
cd /workspace/cmklihhtn00o3ilsd2am55c4v/anicrew

# Deploy all functions at once
supabase functions deploy

# Or deploy individually (recommended for first time)
supabase functions deploy donghua-popular
supabase functions deploy donghua-recent
supabase functions deploy donghua-search
supabase functions deploy search
supabase functions deploy anime
supabase functions deploy episodes
supabase functions deploy stream
supabase functions deploy download
```

**Expected Output:**
```
Deploying function donghua-popular...
Function deployed successfully!
URL: https://YOUR_PROJECT.supabase.co/functions/v1/donghua-popular
```

---

## 🧪 Step 5: Test API

### Get Your API URL

```
https://YOUR_PROJECT_REF.supabase.co/functions/v1
```

### Test with curl

```bash
# Set your API URL
export API_URL="https://YOUR_PROJECT_REF.supabase.co/functions/v1"

# Test popular Donghua
curl "$API_URL/donghua-popular"

# Test recent episodes
curl "$API_URL/donghua-recent"

# Test search
curl "$API_URL/donghua-search?q=斗罗大陆"

# Test stream (use episode ID from search results)
curl "$API_URL/stream/332547"
```

### Test with Browser

1. Open `api-test.html` in browser
2. Update API URL to your Supabase URL
3. Click "Save"
4. Test all endpoints with buttons

---

## 📺 Step 6: Test Video Streaming

### Using VLC

```bash
# Get stream URL from API
curl "$API_URL/stream/332547" | jq -r '.streams[0].url'

# Copy the m3u8 URL and open in VLC
vlc "https://...m3u8"
```

### Using ffplay

```bash
ffplay "https://...m3u8"
```

### Using Browser HTML5 Video

```html
<video controls>
  <source src="https://...m3u8" type="application/x-mpegURL">
</video>
```

**Note:** You may need HLS.js for browser playback:

```html
<script src="https://cdn.jsdelivr.net/npm/hls.js@latest"></script>
<video id="video" controls></video>
<script>
  const video = document.getElementById('video');
  const hls = new Hls();
  hls.loadSource('STREAM_URL_HERE');
  hls.attachMedia(video);
</script>
```

---

## 🔗 Step 7: Connect to Your Frontend

### Example: React/Next.js

```javascript
// lib/api.js
const API_BASE = 'https://YOUR_PROJECT.supabase.co/functions/v1';

export async function getPopularDonghua() {
  const res = await fetch(`${API_BASE}/donghua-popular`);
  return res.json();
}

export async function searchDonghua(query) {
  const res = await fetch(`${API_BASE}/donghua-search?q=${encodeURIComponent(query)}`);
  return res.json();
}

export async function getStreamUrl(episodeId) {
  const res = await fetch(`${API_BASE}/stream/${episodeId}`);
  const data = await res.json();
  return data.streams[0].url; // Get highest quality
}

export async function getEpisodes(animeId) {
  const res = await fetch(`${API_BASE}/episodes/${animeId}`);
  return res.json();
}
```

### Usage in Component

```jsx
import { getPopularDonghua, getStreamUrl } from '@/lib/api';

function DonghuaList() {
  const [donghua, setDonghua] = useState([]);

  useEffect(() => {
    getPopularDonghua().then(data => setDonghua(data.results));
  }, []);

  return (
    <div>
      {donghua.map(item => (
        <div key={item.id}>
          <img src={item.cover} alt={item.title} />
          <h3>{item.title}</h3>
        </div>
      ))}
    </div>
  );
}
```

---

## 🎯 Working Example IDs (For Testing)

These are real Bilibili IDs you can use for testing:

### Anime IDs (for /anime and /episodes)
- `28229` - Douluo Dalu (斗罗大陆)
- `28228` - The King's Avatar (全职高手)
- `39714` - Battle Through The Heavens (斗破苍穹)

### Episode IDs (for /stream and /download)
- `332547` - Sample episode
- `394497` - Sample episode
- `425928` - Sample episode

**Note:** IDs may expire or become unavailable. Use search API to find current working IDs.

---

## ⚙️ Advanced Configuration

### Enable Function Logs

```bash
# View logs in real-time
supabase functions logs stream --follow

# View specific function logs
supabase functions logs donghua-popular
```

### Set Environment Variables (if needed)

```bash
# Set secrets
supabase secrets set MY_SECRET=value

# Access in function
const secret = Deno.env.get('MY_SECRET');
```

---

## 🐛 Troubleshooting

### Error: "Episode not found"
- Invalid episode ID
- Episode removed from Bilibili
- Try different episode ID from search results

### Error: "Region blocked"
- Content is region-locked
- Try VPN or different content
- Not all Donghua available worldwide

### Error: "No streams available"
- Episode may require login/premium
- Try different episode
- Check episode ID is correct

### CORS Errors
- Already handled in API
- If still occurring, check Supabase CORS settings

### Slow Response
- Bilibili API may be slow
- Consider implementing caching layer
- Retry logic already implemented (3 retries)

---

## 📊 API Response Examples

### Popular Donghua Response
```json
{
  "results": [
    {
      "id": "28229",
      "title": "斗罗大陆",
      "cover": "https://i0.hdslb.com/...",
      "type": "donghua"
    }
  ]
}
```

### Stream Response
```json
{
  "streams": [
    {
      "quality": "1080p",
      "type": "hls",
      "url": "https://cn-..."
    }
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
    {
      "episodeId": "332547",
      "number": 1,
      "title": "Episode 1"
    }
  ]
}
```

---

## 🚦 Rate Limiting

Bilibili may rate-limit requests. Best practices:

1. **Cache responses** in your frontend
2. **Debounce search** requests
3. **Limit concurrent** stream requests
4. **Store episode lists** locally

---

## 🔒 Security Notes

1. **API is public** - no authentication required
2. **CORS enabled** for all origins (`*`)
3. **No API keys needed** for basic usage
4. **Rate limiting** handled by Supabase (2M requests/month free tier)

---

## 📈 Monitoring

View analytics in Supabase Dashboard:
- https://supabase.com/dashboard/project/YOUR_PROJECT/functions

**Metrics available:**
- Request count
- Error rate
- Response time
- Geographic distribution

---

## 💰 Pricing

**Supabase Free Tier:**
- 500K Edge Function invocations/month
- 2GB bandwidth
- 2GB Edge Function bandwidth

**After Free Tier:**
- $0.00002 per request
- $0.09 per GB bandwidth

**Estimate:** ~50K video streams/month on free tier

---

## ✅ Deployment Checklist

- [ ] Supabase CLI installed
- [ ] Logged in to Supabase
- [ ] Project created/linked
- [ ] All functions deployed
- [ ] API URL tested with curl
- [ ] Stream URLs tested in VLC
- [ ] Frontend connected
- [ ] Error handling implemented

---

## 🎉 You're Ready!

API is now live at:
```
https://YOUR_PROJECT_REF.supabase.co/functions/v1
```

Use the endpoints in your Donghua streaming site. Good luck! 🚀

---

## 📞 Need Help?

- Supabase Docs: https://supabase.com/docs/guides/functions
- Bilibili API: https://github.com/SocialSisterYi/bilibili-API-collect
- Issues with this API: Check function logs with `supabase functions logs`
