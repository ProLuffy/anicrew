// Shared TypeScript types for Bilibili API

export type StreamQuality = '1080p' | '720p' | '480p' | '360p';
export type StreamType = 'hls' | 'dash';

export interface Stream {
  quality: StreamQuality;
  type: StreamType;
  url: string;
}

export interface StreamResponse {
  streams: Stream[];
  headers: Record<string, string>;
}

export interface DownloadResponse {
  download: {
    quality: StreamQuality;
    url: string;
    size: string;
  };
}

export interface Episode {
  episodeId: string;
  number: number;
  title: string;
}

export interface EpisodesResponse {
  episodes: Episode[];
}

export interface SearchResult {
  id: string;
  title: string;
  cover: string;
  type: 'anime' | 'donghua';
}

export interface SearchResponse {
  results: SearchResult[];
}

export interface AnimeMetadata {
  id: string;
  title: string;
  description: string;
  genres: string[];
  cover: string;
  totalEpisodes: number;
}
