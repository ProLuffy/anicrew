import { corsHeaders } from '../_shared/cors.ts';
import { json, error } from '../_shared/response.ts';
import { getDownload } from '../_extractors/bilibili/download.ts';

export default async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders, status: 200 });
  }

  try {
    // Extract episodeId from URL path
    const url = new URL(req.url);
    const episodeId = url.pathname.split('/').pop();

    // Validate episodeId
    if (!episodeId) {
      return error('Episode ID is required', 400);
    }

    // Call download extractor
    const data = await getDownload(episodeId);

    // Return JSON response
    return json(data);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Internal server error';
    const errorDetails = err instanceof Error ? err.stack : undefined;

    // Handle specific error cases
    if (errorMessage.includes('not found') || errorMessage.includes('No download available')) {
      return error(errorMessage, 404);
    }
    if (errorMessage.includes('region')) {
      return error(errorMessage, 403);
    }
    if (errorMessage.includes('authentication')) {
      return error(errorMessage, 403);
    }

    return error(errorMessage, 500, errorDetails);
  }
};
