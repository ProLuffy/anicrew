import { fetchWithRetry } from '../../_shared/fetch.ts';
import type { EpisodesResponse, Episode } from '../../_shared/types.ts';

// Get episode list for an anime/season
export async function getEpisodes(animeId: string): Promise<EpisodesResponse> {
  try {
    // Try to get episodes from season section API
    const sectionUrl = `https://api.bilibili.com/pgc/web/season/section?season_id=${animeId}`;
    const response = await fetchWithRetry(sectionUrl);

    if (!response.ok) {
      throw new Error(`Failed to fetch episodes: ${response.status}`);
    }

    const data = await response.json();

    // Check if request was successful
    if (data.code !== 0) {
      // Try alternative view API
      return await getEpisodesFromView(animeId);
    }

    // Parse episodes from main section
    const episodesData = data.result?.main_section?.episodes || [];

    if (episodesData.length === 0) {
      // Return empty array, not an error (anime might exist but have no episodes yet)
      return { episodes: [] };
    }

    // Normalize episodes
    const episodes: Episode[] = episodesData.map((ep: any, index: number) => {
      // Extract episode number from various possible fields
      let episodeNumber = index + 1; // Default fallback

      if (ep.title && /^\d+$/.test(ep.title)) {
        episodeNumber = parseInt(ep.title, 10);
      } else if (ep.badge && /^\d+$/.test(ep.badge)) {
        episodeNumber = parseInt(ep.badge, 10);
      } else if (ep.episode_number) {
        episodeNumber = ep.episode_number;
      }

      return {
        episodeId: String(ep.id || ep.ep_id),
        number: episodeNumber,
        title: ep.long_title || ep.title || `Episode ${episodeNumber}`,
      };
    });

    // Sort by episode number
    episodes.sort((a, b) => a.number - b.number);

    return { episodes };
  } catch (err) {
    throw new Error(`Failed to get episodes: ${err instanceof Error ? err.message : 'Unknown error'}`);
  }
}

// Alternative method using view API
async function getEpisodesFromView(animeId: string): Promise<EpisodesResponse> {
  const viewUrl = `https://api.bilibili.com/pgc/view/web/season?season_id=${animeId}`;
  const response = await fetchWithRetry(viewUrl);

  if (!response.ok) {
    throw new Error('Anime not found');
  }

  const data = await response.json();

  if (data.code !== 0) {
    throw new Error('Anime not found');
  }

  const episodesData = data.result?.episodes || [];

  if (episodesData.length === 0) {
    return { episodes: [] };
  }

  const episodes: Episode[] = episodesData.map((ep: any, index: number) => {
    let episodeNumber = index + 1;

    if (ep.title && /^\d+$/.test(ep.title)) {
      episodeNumber = parseInt(ep.title, 10);
    } else if (ep.badge && /^\d+$/.test(ep.badge)) {
      episodeNumber = parseInt(ep.badge, 10);
    }

    return {
      episodeId: String(ep.id || ep.ep_id),
      number: episodeNumber,
      title: ep.long_title || ep.title || `Episode ${episodeNumber}`,
    };
  });

  episodes.sort((a, b) => a.number - b.number);

  return { episodes };
}
