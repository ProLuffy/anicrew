import { corsHeaders } from '../_shared/cors.ts';
import { json, error } from '../_shared/response.ts';
import { getEpisodes } from '../_extractors/bilibili/episodes.ts';

export default async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders, status: 200 });
  }

  try {
    // Extract animeId from URL path
    const url = new URL(req.url);
    const animeId = url.pathname.split('/').pop();

    // Validate animeId
    if (!animeId) {
      return error('Anime ID is required', 400);
    }

    // Call episodes extractor
    const data = await getEpisodes(animeId);

    // Return JSON response
    return json(data);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Internal server error';
    const errorDetails = err instanceof Error ? err.stack : undefined;

    // Handle specific error cases
    if (errorMessage.includes('not found')) {
      return error(errorMessage, 404);
    }

    return error(errorMessage, 500, errorDetails);
  }
};
