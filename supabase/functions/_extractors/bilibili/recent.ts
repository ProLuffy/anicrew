import { fetchWithRetry } from '../../_shared/fetch.ts';

// Strip HTML tags
function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '');
}

interface RecentEpisode {
  episodeId: string;
  animeId: string;
  animeTitle: string;
  episodeNumber: number;
  episodeTitle: string;
  cover: string;
  pubDate: string;
}

interface RecentResponse {
  episodes: RecentEpisode[];
}

// Get recent Donghua episodes from Bilibili timeline
export async function getRecentDonghua(): Promise<RecentResponse> {
  try {
    // Call Bilibili timeline API for Chinese anime
    // types=1 (bangumi), area=2 (China/Donghua)
    const timelineUrl = 'https://api.bilibili.com/pgc/web/timeline/v2?types=1&area=2';
    const response = await fetchWithRetry(timelineUrl);

    if (!response.ok) {
      throw new Error(`Failed to fetch recent donghua: ${response.status}`);
    }

    const data = await response.json();

    if (data.code !== 0) {
      throw new Error('Failed to get recent donghua');
    }

    const timeline = data.result?.timeline || [];
    const recentEpisodes: RecentEpisode[] = [];

    // Extract episodes from timeline (organized by day)
    for (const day of timeline) {
      const episodes = day.episodes || [];
      const date = day.date || '';

      for (const ep of episodes) {
        if (recentEpisodes.length >= 30) break; // Limit to 30 recent episodes

        recentEpisodes.push({
          episodeId: String(ep.ep_id || ep.id),
          animeId: String(ep.season_id),
          animeTitle: stripHtml(ep.title || ep.season_title || 'Unknown Title'),
          episodeNumber: parseInt(ep.pub_index || '0', 10),
          episodeTitle: stripHtml(ep.long_title || ep.pub_index || 'Episode'),
          cover: ep.cover || ep.square_cover || '',
          pubDate: date,
        });
      }

      if (recentEpisodes.length >= 30) break;
    }

    return { episodes: recentEpisodes };
  } catch (err) {
    throw new Error(`Failed to get recent donghua: ${err instanceof Error ? err.message : 'Unknown error'}`);
  }
}
