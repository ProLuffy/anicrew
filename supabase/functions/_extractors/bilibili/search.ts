import { fetchWithRetry } from '../../_shared/fetch.ts';
import type { SearchResponse, SearchResult } from '../../_shared/types.ts';

// Strip HTML tags from string
function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '');
}

// Search for anime/donghua by keyword
export async function search(query: string, donghuaOnly = false): Promise<SearchResponse> {
  if (!query || query.trim().length === 0) {
    throw new Error('Search query cannot be empty');
  }

  try {
    // URL encode the query
    const encodedQuery = encodeURIComponent(query.trim());

    // Call Bilibili search API for bangumi/anime
    // Add area filter for Donghua-only searches
    let searchUrl = `https://api.bilibili.com/x/web-interface/search/type?search_type=media_bangumi&keyword=${encodedQuery}`;
    if (donghuaOnly) {
      searchUrl += '&area=2'; // area=2 is China (Donghua)
    }
    const response = await fetchWithRetry(searchUrl);

    if (!response.ok) {
      throw new Error(`Search request failed: ${response.status}`);
    }

    const data = await response.json();

    // Check if request was successful
    if (data.code !== 0) {
      throw new Error('Search failed');
    }

    const results = data.data?.result || [];

    // No results is not an error, just return empty array
    if (results.length === 0) {
      return { results: [] };
    }

    // Normalize results and limit to top 20
    const searchResults: SearchResult[] = results.slice(0, 20).map((item: any) => {
      // Extract season_id or media_id as the main ID
      const id = String(item.season_id || item.media_id || item.id);

      // Clean up title (strip HTML tags if present)
      const title = stripHtml(item.title || 'Unknown Title');

      // Get cover image
      const cover = item.cover || '';

      // Determine type based on area or style
      let type: 'anime' | 'donghua' = 'anime';
      if (item.areas?.includes('中国') || item.areas?.includes('大陆') || item.area === '中国大陆') {
        type = 'donghua';
      } else if (donghuaOnly) {
        type = 'donghua'; // If filtering for donghua, mark as donghua
      }

      return {
        id,
        title,
        cover,
        type,
      };
    });

    return { results: searchResults };
  } catch (err) {
    throw new Error(`Search failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
  }
}
