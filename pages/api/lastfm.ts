// pages/api/lastfm.ts
import type { NextApiRequest, NextApiResponse } from 'next';

const LASTFM_CONFIG = {
  apiKey: process.env.LASTFM_API_KEY || '',
  baseUrl: 'https://ws.audioscrobbler.com/2.0/',
  timeout: 10000,
};

interface LastFmTrackData {
  artist: string;
  track: string;
  tags: string[];
  primaryGenre: string;
  secondaryGenres: string[];
  listeners: string | null;
  playcount: string | null;
  popularity: number;
  duration: string | null;
  durationMs: number | null;
  album: string | null;
  albumArt: string | null;
  bioSummary: string | null;
  similarArtists: string[];
  energy: 'low' | 'medium' | 'high' | 'explosive';
  mood: string[];
  url: string;
  artistUrl: string;
  source: 'lastfm-api' | 'intelligent-fallback';
  timestamp: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { query } = req.query;

  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'Query parameter is required' });
  }

  try {
    console.log(`🎵 Buscando: ${query}`);
    const data = await fetchLastFmData(query);

    return res.status(200).json({
      success: true,
      data,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('❌ Erro:', error);

    const parts = query.split('-').map(p => p.trim());
    const fallbackData = createIntelligentFallback(
      parts.length > 1 ? parts[0] : '',
      parts.length > 1 ? parts[1] : parts[0]
    );

    return res.status(200).json({
      success: true,
      data: fallbackData,
      fallback: true,
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
}

async function fetchLastFmData(query: string): Promise<LastFmTrackData> {
  const parts = query.includes(',')
    ? query.split(',').map(p => p.trim())
    : query.split('-').map(p => p.trim());

  const artist = parts.length > 1 ? parts[0] : '';
  const track = parts.length > 1 ? parts[1] : parts[0];

  const searchData = await callLastFmAPI('track.search', {
    track,
    ...(artist && { artist }),
    limit: '1'
  });

  if (!searchData?.results?.trackmatches?.track?.[0]) {
    throw new Error('Nenhuma música encontrada');
  }

  const topResult = searchData.results.trackmatches.track[0];
  const foundArtist = topResult.artist;
  const foundTrack = topResult.name;

  const [trackInfo, artistInfo] = await Promise.all([
    callLastFmAPI('track.getInfo', {
      artist: foundArtist,
      track: foundTrack
    }),
    callLastFmAPI('artist.getInfo', {
      artist: foundArtist
    })
  ]);

  return processLastFmData(trackInfo, artistInfo, foundArtist, foundTrack);
}

async function callLastFmAPI(method: string, params: Record<string, string>) {
  const apiParams = new URLSearchParams({
    method,
    api_key: LASTFM_CONFIG.apiKey,
    format: 'json',
    ...params
  });

  const url = `${LASTFM_CONFIG.baseUrl}?${apiParams}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), LASTFM_CONFIG.timeout);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'VercelLastFmApp/1.0',
        'Accept': 'application/json',
      },
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    if (data.error) {
      throw new Error(`Last.fm Error: ${data.message}`);
    }

    return data;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

function processLastFmData(
  trackInfo: any,
  artistInfo: any,
  artist: string,
  track: string
): LastFmTrackData {
  const trackData = trackInfo?.track || {};
  const artistData = artistInfo?.artist || {};

  const tags = trackData?.toptags?.tag?.slice(0, 10)?.map((t: any) => t.name) || [];
  const artistTags = artistData?.tags?.tag?.slice(0, 5)?.map((t: any) => t.name) || [];
  const allTags = [...new Set([...tags, ...artistTags])].slice(0, 10);

  const listeners = trackData.listeners ? parseInt(trackData.listeners) : null;
  const playcount = trackData.playcount ? parseInt(trackData.playcount) : null;
  const duration = trackData.duration ? parseInt(trackData.duration) : null;

  const album = trackData?.album?.title || null;
  const albumArt = trackData?.album?.image?.find((img: any) => img.size === 'large')?.['#text'] || null;
  const bioSummary = artistData?.bio?.summary?.replace(/<[^>]*>/g, '').slice(0, 200) || null;
  const similarArtists = artistData?.similar?.artist?.slice(0, 5)?.map((a: any) => a.name) || [];

  const popularity = calculatePopularity(listeners, playcount);
  const energy = detectEnergyLevel(allTags);
  const mood = detectMood(allTags, bioSummary);

  return {
    artist,
    track,
    tags: allTags,
    primaryGenre: allTags[0] || 'unknown',
    secondaryGenres: allTags.slice(1, 4),
    listeners: listeners ? listeners.toLocaleString() : null,
    playcount: playcount ? playcount.toLocaleString() : null,
    popularity,
    duration: duration ? formatDuration(duration) : null,
    durationMs: duration,
    album,
    albumArt,
    bioSummary,
    similarArtists,
    energy,
    mood,
    url: trackData?.url || `https://www.last.fm/music/${encodeURIComponent(artist)}/_/${encodeURIComponent(track)}`,
    artistUrl: `https://www.last.fm/music/${encodeURIComponent(artist)}`,
    source: 'lastfm-api',
    timestamp: new Date().toISOString()
  };
}

function formatDuration(ms: number): string {
  const mins = Math.floor(ms / 60000);
  const secs = Math.floor((ms % 60000) / 1000);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function calculatePopularity(listeners: number | null, playcount: number | null): number {
  if (!listeners && !playcount) return 0;
  const listenerScore = listeners ? Math.min(Math.log10(listeners) * 10, 50) : 0;
  const playcountScore = playcount ? Math.min(Math.log10(playcount) * 5, 50) : 0;
  return Math.round(listenerScore + playcountScore);
}

function detectEnergyLevel(tags: string[]): 'low' | 'medium' | 'high' | 'explosive' {
  const lowerTags = tags.map(t => t.toLowerCase()).join(' ');

  if (/metal|punk|hardcore|dubstep|drum and bass|aggressive/i.test(lowerTags)) return 'explosive';
  if (/rock|electronic|dance|edm|energetic|upbeat/i.test(lowerTags)) return 'high';
  if (/indie|alternative|pop|funk|soul/i.test(lowerTags)) return 'medium';
  if (/ambient|chill|lo-?fi|acoustic|ballad|calm/i.test(lowerTags)) return 'low';

  return 'medium';
}

function detectMood(tags: string[], bio: string | null): string[] {
  const text = [...tags, bio || ''].join(' ').toLowerCase();

  const moodKeywords: Record<string, RegExp> = {
    dark: /dark|goth|melancholic/,
    energetic: /energetic|upbeat|party|dance/,
    happy: /happy|cheerful|fun|joy/,
    sad: /sad|emotional|pain/,
    chill: /chill|relax|calm|peaceful/,
    romantic: /romantic|love|passion/,
  };

  const detectedMoods: string[] = [];
  for (const [mood, regex] of Object.entries(moodKeywords)) {
    if (regex.test(text)) {
      detectedMoods.push(mood);
    }
  }

  return detectedMoods.length > 0 ? detectedMoods : ['neutral'];
}

function createIntelligentFallback(artist: string, track: string): LastFmTrackData {
  const query = `${artist} ${track}`.toLowerCase();

  let detectedGenre = 'indie';
  let detectedTags = ['alternative', 'indie', 'pop'];
  let energy: 'low' | 'medium' | 'high' | 'explosive' = 'medium';
  let mood = ['neutral'];

  if (/rock|punk|grunge|alternative|metal/i.test(query)) {
    detectedGenre = 'rock';
    detectedTags = ['rock', 'alternative'];
    energy = 'high';
    mood = ['energetic'];
  } else if (/electronic|edm|techno|house/i.test(query)) {
    detectedGenre = 'electronic';
    detectedTags = ['electronic', 'edm'];
    energy = 'explosive';
    mood = ['energetic'];
  }

  return {
    artist: artist || 'Unknown Artist',
    track,
    tags: detectedTags,
    primaryGenre: detectedGenre,
    secondaryGenres: detectedTags.slice(1),
    listeners: null,
    playcount: null,
    popularity: 50,
    duration: null,
    durationMs: null,
    album: null,
    albumArt: null,
    bioSummary: null,
    similarArtists: [],
    energy,
    mood,
    url: '',
    artistUrl: '',
    source: 'intelligent-fallback',
    timestamp: new Date().toISOString()
  };
}
