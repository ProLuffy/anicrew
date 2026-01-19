import { corsHeaders } from './cors.ts';

// Standardized JSON response helper
export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

// Standardized error response helper
export function error(message: string, status = 500, details?: string): Response {
  const errorData: { error: string; details?: string } = { error: message };
  if (details) {
    errorData.details = details;
  }

  return new Response(JSON.stringify(errorData), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}
