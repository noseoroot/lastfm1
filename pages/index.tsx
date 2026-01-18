import { useState } from 'react';
import Head from 'next/head';

interface LastFmData {
  artist: string;
  track: string;
  tags: string[];
  primaryGenre: string;
  listeners: string | null;
  playcount: string | null;
  popularity: number;
  duration: string | null;
  album: string | null;
  albumArt: string | null;
  energy: string;
  mood: string[];
  url: string;
  source: string;
}

export default function Home() {
  const [query, setQuery] = useState('');
  const [data, setData] = useState<LastFmData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/lastfm?query=${encodeURIComponent(query)}`);
      const result = await response.json();

      if (result.success) {
        setData(result.data);
      } else {
        setError(result.error || 'Erro ao buscar dados');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickSearches = [
    'Queen - Bohemian Rhapsody',
    'Radiohead - Creep',
    'Nirvana - Smells Like Teen Spirit',
    'The Beatles - Hey Jude'
  ];

  return (
    <>
      <Head>
        <title>Last.fm API - Next.js + Vercel</title>
        <meta name="description" content="Last.fm API integration with Next.js" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black text-white">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              🎵 Last.fm API
            </h1>
            <p className="text-gray-300 text-lg">
              Busque informações sobre músicas usando a API Last.fm
            </p>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="mb-8">
            <div className="flex gap-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Digite: Artista - Música"
                className="flex-1 px-6 py-4 bg-white/10 backdrop-blur-lg border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {loading ? '⏳ Buscando...' : '🔍 Buscar'}
              </button>
            </div>
          </form>

          {/* Quick Searches */}
          <div className="mb-8">
            <p className="text-sm text-gray-400 mb-3">Buscas rápidas:</p>
            <div className="flex flex-wrap gap-2">
              {quickSearches.map((search) => (
                <button
                  key={search}
                  onClick={() => {
                    setQuery(search);
                    handleSearch({ preventDefault: () => {} } as any);
                  }}
                  className="px-4 py-2 text-sm bg-white/5 hover:bg-white/10 backdrop-blur-lg border border-white/10 rounded-full transition-all"
                  disabled={loading}
                >
                  {search}
                </button>
              ))}
            </div>
          </div>

          {/* Error State */}
          {error && (
            <div className="mb-6 p-4 bg-red-500/20 backdrop-blur-lg border border-red-500/30 rounded-xl">
              <p className="text-red-200">❌ {error}</p>
            </div>
          )}

          {/* Results */}
          {data && (
            <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl overflow-hidden shadow-2xl">
              {/* Header */}
              <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-8">
                <div className="flex items-start gap-6">
                  {data.albumArt && (
                    <img
                      src={data.albumArt}
                      alt={data.album || 'Album art'}
                      className="w-32 h-32 rounded-xl shadow-2xl"
                    />
                  )}
                  <div className="flex-1">
                    <h2 className="text-4xl font-bold mb-2">{data.track}</h2>
                    <p className="text-2xl opacity-90">{data.artist}</p>
                    {data.album && (
                      <p className="text-sm opacity-75 mt-2">💿 {data.album}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6 bg-black/20">
                <StatCard icon="⭐" label="Popularidade" value={`${data.popularity}/100`} />
                <StatCard icon="⚡" label="Energia" value={data.energy} />
                <StatCard icon="👥" label="Ouvintes" value={data.listeners || 'N/A'} />
                <StatCard icon="▶️" label="Plays" value={data.playcount || 'N/A'} />
              </div>

              {/* Details */}
              <div className="p-6 space-y-4">
                {data.duration && (
                  <InfoRow label="⏱️ Duração" value={data.duration} />
                )}

                <InfoRow
                  label="🎸 Gênero"
                  value={<span className="font-semibold">{data.primaryGenre}</span>}
                />

                <InfoRow
                  label="🎭 Mood"
                  value={
                    <div className="flex gap-2">
                      {data.mood.map((m) => (
                        <span
                          key={m}
                          className="px-3 py-1 bg-purple-500/30 rounded-full text-sm"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  }
                />

                {data.tags.length > 0 && (
                  <InfoRow
                    label="🏷️ Tags"
                    value={
                      <div className="flex flex-wrap gap-2">
                        {data.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-3 py-1 bg-white/10 rounded text-sm"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    }
                  />
                )}

                <InfoRow
                  label="🔗 Link"
                  value={
                    <a
                      href={data.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-purple-400 hover:text-purple-300 underline"
                    >
                      Ver no Last.fm
                    </a>
                  }
                />

                <div className="pt-4 border-t border-white/10 text-xs text-gray-400">
                  📊 Fonte: {data.source === 'lastfm-api' ? 'Last.fm API' : 'Fallback Inteligente'}
                </div>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!data && !loading && !error && (
            <div className="text-center py-16 text-gray-400">
              <p className="text-6xl mb-4">🎵</p>
              <p className="text-xl">Pesquise uma música para ver os detalhes</p>
            </div>
          )}

          {/* Footer */}
          <div className="text-center mt-12 text-gray-500 text-sm">
            <p>Feito com ❤️ usando Next.js + Vercel</p>
          </div>
        </div>
      </main>
    </>
  );
}

function StatCard({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="text-center">
      <p className="text-3xl mb-2">{icon}</p>
      <p className="text-sm text-gray-400">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <span className="text-gray-400 min-w-[120px]">{label}</span>
      <div className="flex-1">{value}</div>
    </div>
  );
}
