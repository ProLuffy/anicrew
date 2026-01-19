import { fetchWithRetry } from '../../_shared/fetch.ts';
import type { StreamResponse, Stream, StreamQuality } from '../../_shared/types.ts';

// Quality mapping: Bilibili qn values to readable quality labels
const QUALITY_MAP: Record<number, StreamQuality> = {
  80: '1080p',
  64: '720p',
  32: '480p',
  16: '360p',
};

const QUALITY_VALUES = [80, 64, 32, 16]; // Ordered by quality (highest first)

interface AidCid {
  aid: number;
  cid: number;
}

// Step 1: Resolve episodeId (ep_id) to aid + cid
async function resolveEpisodeToAidCid(episodeId: string): Promise<AidCid> {
  // Try to get episode info from season API
  // Note: episodeId might be ep_id or could be season_id depending on usage
  // We'll try multiple strategies

  // Strategy 1: Try as ep_id directly via player info API
  try {
    const epInfoUrl = `https://api.bilibili.com/pgc/player/web/playurl?ep_id=${episodeId}`;
    const response = await fetchWithRetry(epInfoUrl);

    if (!response.ok) {
      throw new Error(`Failed to fetch episode info: ${response.status}`);
    }

    const data = await response.json();

    // Check if we got aid and cid from this response
    if (data?.result?.video_info) {
      const aid = data.result.video_info.aid || data.result.video_info.avid;
      const cid = data.result.video_info.cid;
      if (aid && cid) {
        return { aid, cid };
      }
    }
  } catch (err) {
    // Continue to next strategy
    console.error('Strategy 1 failed:', err);
  }

  // Strategy 2: Try to get from season section API (if episodeId is actually season_id)
  try {
    const sectionUrl = `https://api.bilibili.com/pgc/web/season/section?season_id=${episodeId}`;
    const response = await fetchWithRetry(sectionUrl);

    if (!response.ok) {
      throw new Error(`Failed to fetch season section: ${response.status}`);
    }

    const data = await response.json();

    if (data?.result?.main_section?.episodes?.[0]) {
      const episode = data.result.main_section.episodes[0];
      const aid = episode.aid;
      const cid = episode.cid;
      if (aid && cid) {
        return { aid, cid };
      }
    }
  } catch (err) {
    console.error('Strategy 2 failed:', err);
  }

  // Strategy 3: If episodeId looks like an aid (numeric), try pagelist API
  if (/^\d+$/.test(episodeId)) {
    try {
      const pagelistUrl = `https://api.bilibili.com/x/player/pagelist?aid=${episodeId}`;
      const response = await fetchWithRetry(pagelistUrl);

      if (!response.ok) {
        throw new Error(`Failed to fetch pagelist: ${response.status}`);
      }

      const data = await response.json();

      if (data?.data?.[0]?.cid) {
        return {
          aid: parseInt(episodeId, 10),
          cid: data.data[0].cid,
        };
      }
    } catch (err) {
      console.error('Strategy 3 failed:', err);
    }
  }

  throw new Error('Episode not found - unable to resolve aid and cid');
}

// Step 2: Get playurl from Bilibili API for a specific quality
async function getPlayurlForQuality(aid: number, cid: number, qn: number): Promise<Stream | null> {
  try {
    const playurlParams = new URLSearchParams({
      aid: aid.toString(),
      cid: cid.toString(),
      qn: qn.toString(),
      fnval: '4048', // Enable DASH + HLS
      fourk: '1',
    });

    const playurlUrl = `https://api.bilibili.com/x/player/playurl?${playurlParams.toString()}`;
    const response = await fetchWithRetry(playurlUrl);

    if (!response.ok) {
      // 403 might indicate region block or auth required
      if (response.status === 403) {
        throw new Error('Content not available in your region');
      }
      return null;
    }

    const data = await response.json();

    // Check for error in response
    if (data.code !== 0) {
      // Code -404 or similar means content not available
      if (data.code === -404) {
        return null;
      }
      throw new Error(data.message || 'Failed to get playurl');
    }

    const result = data.data || data.result;
    if (!result) {
      return null;
    }

    // Try to extract HLS URL first (more compatible)
    if (result.durl && result.durl.length > 0) {
      const url = result.durl[0].url;
      if (url) {
        return {
          quality: QUALITY_MAP[qn] || '720p',
          type: 'hls',
          url,
        };
      }
    }

    // Try DASH format
    if (result.dash && result.dash.video && result.dash.video.length > 0) {
      // Find the video stream matching requested quality
      const videoStream = result.dash.video.find((v: any) => v.id === qn) || result.dash.video[0];
      const url = videoStream.baseUrl || videoStream.base_url || videoStream.url;

      if (url) {
        return {
          quality: QUALITY_MAP[qn] || '720p',
          type: 'dash',
          url,
        };
      }
    }

    return null;
  } catch (err) {
    console.error(`Failed to get playurl for qn=${qn}:`, err);
    return null;
  }
}

// Main export: Get all available streams for an episode
export async function getStream(episodeId: string): Promise<StreamResponse> {
  // Step 1: Resolve to aid + cid
  const { aid, cid } = await resolveEpisodeToAidCid(episodeId);

  // Step 2: Get streams for all quality levels
  const streams: Stream[] = [];

  for (const qn of QUALITY_VALUES) {
    const stream = await getPlayurlForQuality(aid, cid, qn);
    if (stream) {
      streams.push(stream);
    }
  }

  // If no streams found, throw error
  if (streams.length === 0) {
    throw new Error('No streams available for this episode');
  }

  // Return response with required headers
  return {
    streams,
    headers: {
      'Referer': 'https://www.bilibili.com',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    },
  };
}
