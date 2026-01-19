import { corsHeaders } from '../_shared/cors.ts';
import { json, error } from '../_shared/response.ts';
import { getRecentDonghua } from '../_extractors/bilibili/recent.ts';

export default async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders, status: 200 });
  }

  try {
    // Get recent Donghua episodes
    const data = await getRecentDonghua();

    // Return JSON response
    return json(data);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Internal server error';
    const errorDetails = err instanceof Error ? err.stack : undefined;

    return error(errorMessage, 500, errorDetails);
  }
};
