import { fetchWithRetry } from '../../_shared/fetch.ts';
import type { SearchResult } from '../../_shared/types.ts';

// Strip HTML tags from string
function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '');
}

interface PopularResponse {
  results: SearchResult[];
}

// Get popular Donghua from Bilibili timeline
export async function getPopularDonghua(): Promise<PopularResponse> {
  try {
    // Call Bilibili timeline API for Chinese anime (Donghua)
    // Filter by area=cn (Chinese content)
    const timelineUrl = 'https://api.bilibili.com/pgc/web/timeline/v2?types=1&area=2';
    const response = await fetchWithRetry(timelineUrl);

    if (!response.ok) {
      throw new Error(`Failed to fetch popular donghua: ${response.status}`);
    }

    const data = await response.json();

    if (data.code !== 0) {
      throw new Error('Failed to get popular donghua');
    }

    // Extract timeline items
    const items = data.result?.timeline || [];
    const allEpisodes: any[] = [];

    // Flatten all episodes from timeline
    items.forEach((day: any) => {
      if (day.episodes && Array.isArray(day.episodes)) {
        allEpisodes.push(...day.episodes);
      }
    });

    if (allEpisodes.length === 0) {
      return { results: [] };
    }

    // Deduplicate by season_id and take top 20
    const seenIds = new Set<string>();
    const uniqueDonghua: SearchResult[] = [];

    for (const ep of allEpisodes) {
      const seasonId = String(ep.season_id);

      if (!seenIds.has(seasonId) && uniqueDonghua.length < 20) {
        seenIds.add(seasonId);

        uniqueDonghua.push({
          id: seasonId,
          title: stripHtml(ep.title || ep.season_title || 'Unknown Title'),
          cover: ep.cover || ep.square_cover || '',
          type: 'donghua',
        });
      }
    }

    return { results: uniqueDonghua };
  } catch (err) {
    throw new Error(`Failed to get popular donghua: ${err instanceof Error ? err.message : 'Unknown error'}`);
  }
}

// Alternative: Get popular from ranking API
export async function getPopularDonghuaFromRanking(): Promise<PopularResponse> {
  try {
    // Use Bilibili ranking API for Donghua
    const rankingUrl = 'https://api.bilibili.com/pgc/season/index/result?season_version=-1&area=2&is_finish=-1&copyright=-1&season_status=-1&season_month=-1&year=-1&style_id=-1&order=2&st=1&sort=0&page=1&season_type=1&pagesize=20';
    const response = await fetchWithRetry(rankingUrl);

    if (!response.ok) {
      throw new Error(`Failed to fetch ranking: ${response.status}`);
    }

    const data = await response.json();

    if (data.code !== 0) {
      throw new Error('Failed to get ranking');
    }

    const items = data.data?.list || [];

    if (items.length === 0) {
      return { results: [] };
    }

    const donghua: SearchResult[] = items.map((item: any) => ({
      id: String(item.season_id || item.media_id),
      title: stripHtml(item.title || 'Unknown Title'),
      cover: item.cover || '',
      type: 'donghua',
    }));

    return { results: donghua };
  } catch (err) {
    // Fallback to timeline if ranking fails
    console.error('Ranking API failed, falling back to timeline:', err);
    return await getPopularDonghua();
  }
}
