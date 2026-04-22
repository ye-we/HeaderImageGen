'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { render } from './render';
import type { Favorite } from './lib/types';
import { FORMATS } from './lib/palettes';
import type { ModeName } from './lib/palettes';

const MODES: ModeName[] = [
  'attractor', 'tessellation', 'reaction', 'celestial', 'warp', 'mosaic',
  'erosion', 'dendrite', 'interference', 'weave', 'scatter', 'fracture',
];

export default function Gallery() {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [filter, setFilter] = useState<ModeName | 'all'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'seed'>('newest');
  const [selected, setSelected] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      setFavorites(JSON.parse(localStorage.getItem('sx-favorites') || '[]'));
    } catch { /* empty */ }
  }, []);

  const save = (favs: Favorite[]) => {
    setFavorites(favs);
    localStorage.setItem('sx-favorites', JSON.stringify(favs));
  };

  const deleteFav = (i: number) => {
    save(favorites.filter((_, idx) => idx !== i));
    if (selected === i) setSelected(null);
    showToast('Removed from favorites');
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };

  const exportFav = (fav: Favorite) => {
    const { width, height } = FORMATS[fav.format];
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    render(canvas, {
      seed: fav.seed, mode: fav.mode, theme: fav.theme, format: fav.format,
      colorMix: fav.colorMix, composition: fav.composition, overlayText: fav.overlayText,
    });
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `scholarxiv-${fav.seed}-${fav.mode}.png`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('PNG exported');
    }, 'image/png');
  };

  // Filter and sort
  let filtered = filter === 'all' ? favorites : favorites.filter(f => f.mode === filter);
  if (sortBy === 'newest') filtered = [...filtered].sort((a, b) => b.savedAt - a.savedAt);
  else if (sortBy === 'oldest') filtered = [...filtered].sort((a, b) => a.savedAt - b.savedAt);
  else filtered = [...filtered].sort((a, b) => a.seed - b.seed);

  const selectedFav = selected !== null ? favorites[selected] : null;

  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    const stored = localStorage.getItem('sx-dark-mode');
    if (stored !== null) return stored === 'true';
    return false;
  });
  const lt = !darkMode;
  const accent = '#40916c';
  const bg = lt ? '#f0f0f0' : '#060504';
  const panelBg = lt ? '#f8f8f8' : '#0c0a08';
  const fg = lt ? '#1a1a1a' : '#e0dcd4';
  const muted = lt ? '#888' : '#5a5448';
  const border = lt ? '#d4d4d4' : '#1e1a14';
  const pillBg = lt ? '#eee' : '#16130f';

  return (
    <div style={{
      background: bg, minHeight: '100vh', color: fg,
      fontFamily: '"DM Mono", "Courier New", monospace',
      padding: '2rem',
    }}>
      <style>{`@keyframes toast-in { from { opacity: 0; transform: translateX(-50%) translateY(10px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }`}</style>

      {toast && (
        <div style={{
          position: 'fixed', bottom: '2rem', left: '50%', transform: 'translateX(-50%)',
          background: accent, color: '#0a0908',
          padding: '0.5rem 1.25rem', borderRadius: 8,
          fontSize: '0.6rem', letterSpacing: '0.15em', textTransform: 'uppercase',
          fontWeight: 600, zIndex: 100, boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          animation: 'toast-in 0.2s ease-out',
        }}>{toast}</div>
      )}

      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem',
        }}>
          <div>
            <h1 style={{
              fontSize: '0.65rem', letterSpacing: '0.3em', textTransform: 'uppercase',
              color: muted, margin: 0,
            }}>SAVED GENERATIONS</h1>
            <div style={{ fontSize: '0.5rem', color: muted, marginTop: '0.3rem' }}>
              {favorites.length} saved &middot; {filtered.length} shown
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
            <button onClick={() => { setDarkMode(d => { localStorage.setItem('sx-dark-mode', String(!d)); return !d; }); }}
              style={{
                background: pillBg, border: `1px solid ${border}`, color: fg,
                padding: '0.25rem 0.5rem', fontSize: '0.5rem',
                fontFamily: '"DM Mono", "Courier New", monospace',
                letterSpacing: '0.08em', cursor: 'pointer', borderRadius: 3,
              }}>{darkMode ? '\u263E' : '\u263C'}</button>
            <Link href="/header-generator" style={{
              background: pillBg, border: `1px solid ${border}`, color: fg,
              padding: '0.3rem 0.7rem', fontSize: '0.5rem',
              letterSpacing: '0.12em', textTransform: 'uppercase',
              textDecoration: 'none', borderRadius: 3,
            }}>BACK TO GENERATOR</Link>
          </div>
        </div>

        {/* Filters */}
        <div style={{
          display: 'flex', gap: '0.5rem', marginBottom: '1.25rem',
          flexWrap: 'wrap', alignItems: 'center',
        }}>
          <span style={{ fontSize: '0.45rem', color: muted, letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            FILTER
          </span>
          <PillBtn label="All" active={filter === 'all'} onClick={() => setFilter('all')}
            accent={accent} pillBg={pillBg} border={border} fg={fg} />
          {MODES.filter(m => favorites.some(f => f.mode === m)).map(m => (
            <PillBtn key={m} label={m} active={filter === m} onClick={() => setFilter(m)}
              accent={accent} pillBg={pillBg} border={border} fg={fg} />
          ))}
          <span style={{ width: '1rem' }} />
          <span style={{ fontSize: '0.45rem', color: muted, letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            SORT
          </span>
          {(['newest', 'oldest', 'seed'] as const).map(s => (
            <PillBtn key={s} label={s} active={sortBy === s} onClick={() => setSortBy(s)}
              accent={accent} pillBg={pillBg} border={border} fg={fg} />
          ))}
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '4rem 2rem', color: muted,
            fontSize: '0.6rem', letterSpacing: '0.15em',
          }}>
            {favorites.length === 0
              ? 'No favorites yet. Use the \u2606 button in the generator to save images you like.'
              : 'No favorites match this filter.'}
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '1rem',
          }}>
            {filtered.map((fav) => {
              const origIdx = favorites.indexOf(fav);
              const isSelected = selected === origIdx;
              return (
                <div key={origIdx}
                  onClick={() => setSelected(isSelected ? null : origIdx)}
                  style={{
                    background: panelBg, borderRadius: 8,
                    border: `1px solid ${isSelected ? accent : border}`,
                    overflow: 'hidden', transition: 'border-color 0.15s',
                    cursor: 'pointer',
                  }}>
                  <img
                    src={fav.thumbnail} alt={`Seed ${fav.seed}`}
                    style={{ display: 'block', width: '100%', height: 'auto' }}
                  />
                  <div style={{ padding: '0.6rem 0.75rem' }}>
                    <div style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      marginBottom: '0.35rem',
                    }}>
                      <span style={{ fontSize: '0.55rem', color: fg, fontWeight: 600 }}>
                        {fav.seed}
                      </span>
                      <span style={{ fontSize: '0.45rem', color: muted }}>
                        {new Date(fav.savedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div style={{
                      display: 'flex', gap: '0.3rem', flexWrap: 'wrap', marginBottom: '0.5rem',
                    }}>
                      <Tag label={fav.mode} color={accent} bg={pillBg} border={border} />
                      <Tag label={fav.theme} color={fg} bg={pillBg} border={border} />
                      <Tag label={fav.format} color={fg} bg={pillBg} border={border} />
                    </div>
                    {isSelected && (
                      <div onClick={e => e.stopPropagation()} style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                        <SmallBtn label="EXPORT PNG" onClick={() => exportFav(fav)}
                          bg={accent} border={accent} color="#0a0908" />
                        <Link href={`/header-generator?s=${fav.seed}&m=${fav.mode}&t=${fav.theme}&f=${fav.format}&c=${fav.composition}&w=${fav.colorMix.white}&b=${fav.colorMix.black}&e=${fav.colorMix.emerald}&p=${fav.colorMix.purple}${fav.overlayText !== 'SCHOLARXIV' ? '&o=' + encodeURIComponent(fav.overlayText) : ''}`}
                          style={{
                            background: pillBg, border: `1px solid ${border}`, color: fg,
                            padding: '0.2rem 0.45rem', fontSize: '0.42rem',
                            letterSpacing: '0.08em', textTransform: 'uppercase',
                            textDecoration: 'none', borderRadius: 3,
                            fontFamily: '"DM Mono", monospace',
                          }}>OPEN IN EDITOR</Link>
                        <SmallBtn label="DELETE" onClick={() => deleteFav(origIdx)}
                          bg={pillBg} border="#4a2020" color="#c05050" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function PillBtn({ label, active, onClick, accent, pillBg, border, fg }: {
  label: string; active: boolean; onClick: () => void;
  accent: string; pillBg: string; border: string; fg: string;
}) {
  return (
    <button onClick={onClick} style={{
      background: active ? accent + '20' : pillBg,
      border: `1px solid ${active ? accent : border}`,
      color: active ? accent : fg,
      padding: '0.2rem 0.45rem', fontSize: '0.45rem',
      fontFamily: '"DM Mono", "Courier New", monospace',
      letterSpacing: '0.08em', textTransform: 'uppercase',
      cursor: 'pointer', borderRadius: 3,
    }}>{label}</button>
  );
}

function Tag({ label, color, bg, border }: {
  label: string; color: string; bg: string; border: string;
}) {
  return (
    <span style={{
      fontSize: '0.4rem', color, padding: '0.15rem 0.35rem',
      background: bg, border: `1px solid ${border}`,
      borderRadius: 2, textTransform: 'uppercase', letterSpacing: '0.06em',
    }}>{label}</span>
  );
}

function SmallBtn({ label, onClick, bg, border, color }: {
  label: string; onClick: () => void; bg: string; border: string; color: string;
}) {
  return (
    <button onClick={onClick} style={{
      background: bg, border: `1px solid ${border}`, color,
      padding: '0.2rem 0.45rem', fontSize: '0.42rem',
      fontFamily: '"DM Mono", "Courier New", monospace',
      letterSpacing: '0.08em', textTransform: 'uppercase',
      cursor: 'pointer', borderRadius: 3,
    }}>{label}</button>
  );
}
