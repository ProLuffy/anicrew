import { getStream } from './stream.ts';
import type { DownloadResponse } from '../../_shared/types.ts';

// Download extractor - reuses stream logic and picks best downloadable format
export async function getDownload(episodeId: string): Promise<DownloadResponse> {
  // Get all available streams
  const streamResponse = await getStream(episodeId);

  // Filter streams to find best downloadable option
  // Priority: HLS (more compatible for direct download) > DASH
  // Pick highest quality available

  // First, try to find HLS streams
  const hlsStreams = streamResponse.streams.filter((s) => s.type === 'hls');

  if (hlsStreams.length > 0) {
    // HLS streams are already sorted by quality (highest first)
    const bestHls = hlsStreams[0];
    return {
      download: {
        quality: bestHls.quality,
        url: bestHls.url,
        size: 'Unknown', // Size estimation would require HEAD request
      },
    };
  }

  // Fallback to DASH if no HLS available
  const dashStreams = streamResponse.streams.filter((s) => s.type === 'dash');

  if (dashStreams.length > 0) {
    const bestDash = dashStreams[0];
    return {
      download: {
        quality: bestDash.quality,
        url: bestDash.url,
        size: 'Requires audio merge', // DASH video-only stream
      },
    };
  }

  // No downloadable format found
  throw new Error('No download available for this episode');
}
