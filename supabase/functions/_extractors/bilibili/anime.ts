import { fetchWithRetry } from '../../_shared/fetch.ts';
import type { AnimeMetadata } from '../../_shared/types.ts';

// Get anime metadata by ID
export async function getAnime(id: string): Promise<AnimeMetadata> {
  try {
    // Call Bilibili season view API
    const viewUrl = `https://api.bilibili.com/pgc/view/web/season?season_id=${id}`;
    const response = await fetchWithRetry(viewUrl);

    if (!response.ok) {
      throw new Error(`Failed to fetch anime: ${response.status}`);
    }

    const data = await response.json();

    // Check if request was successful
    if (data.code !== 0) {
      throw new Error('Anime not found');
    }

    const result = data.result;

    if (!result) {
      throw new Error('Anime not found');
    }

    // Extract metadata
    const title = result.title || result.season_title || 'Unknown Title';
    const description = result.evaluate || result.summary || '';
    const genres = result.styles || [];
    const cover = result.cover || result.square_cover || '';
    const totalEpisodes = result.total || result.episodes?.length || 0;

    return {
      id,
      title,
      description,
      genres,
      cover,
      totalEpisodes,
    };
  } catch (err) {
    throw new Error(`Failed to get anime metadata: ${err instanceof Error ? err.message : 'Unknown error'}`);
  }
}
