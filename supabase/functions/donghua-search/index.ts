import { corsHeaders } from '../_shared/cors.ts';
import { json, error } from '../_shared/response.ts';
import { search } from '../_extractors/bilibili/search.ts';

export default async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders, status: 200 });
  }

  try {
    // Extract query parameter from URL
    const url = new URL(req.url);
    const query = url.searchParams.get('q');

    // Validate query
    if (!query) {
      return error('Query parameter "q" is required', 400);
    }

    // Call search extractor with donghuaOnly=true
    const data = await search(query, true);

    // Return JSON response
    return json(data);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Internal server error';
    const errorDetails = err instanceof Error ? err.stack : undefined;

    // Handle specific error cases
    if (errorMessage.includes('empty')) {
      return error(errorMessage, 400);
    }

    return error(errorMessage, 500, errorDetails);
  }
};
