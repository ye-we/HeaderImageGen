'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { render, type RenderOptions, type CompositionName } from './render';
import {
  FORMATS,
  type ColorMix, type ModeName, type ThemeName, type FormatName,
} from './lib/palettes';
import type { Favorite } from './lib/types';
import { MODES, THEME_LIST, FORMAT_LIST, COMP_LIST, MAX_HISTORY } from './lib/constants';
import { stateToParams, paramsToState } from './lib/url-state';
import { GridThumb, SectionLabel, PillRow, Pill, ColorSlider, Btn } from './ui';
import { BlogMockup, TwitterMockup, InstagramMockup } from './Mockups';

// --- Hooks ---

function useIsMobile(breakpoint = 840) {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const check = () => setMobile(window.innerWidth < breakpoint);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [breakpoint]);
  return mobile;
}

// --- Main Component ---

export default function HeaderGenerator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mockCanvasRef = useRef<HTMLCanvasElement>(null);
  const twitterCanvasRef = useRef<HTMLCanvasElement>(null);

  const searchParams = useSearchParams();

  // Load initial state from URL
  const initial = typeof window !== 'undefined' ? paramsToState(window.location.search) : {} as ReturnType<typeof paramsToState>;

  const [seed, setSeed] = useState(() => initial.seed ?? Math.floor(Math.random() * 999983));
  const [seedInput, setSeedInput] = useState('');
  const [mode, setMode] = useState<ModeName>(initial.mode ?? 'mosaic');
  const [themeName, setThemeName] = useState<ThemeName>(initial.theme ?? 'White');
  const [format, setFormat] = useState<FormatName>(initial.format ?? 'blog');
  const [composition, setComposition] = useState<CompositionName>(initial.composition ?? 'auto');
  const [colorMix, setColorMix] = useState<ColorMix>(initial.colorMix ?? { white: 100, black: 100, emerald: 0, purple: 0 });
  const [overlayText, setOverlayText] = useState(initial.overlayText ?? 'SCHOLARXIV');
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    const stored = localStorage.getItem('sx-dark-mode');
    if (stored !== null) return stored === 'true';
    return false;
  });
  const [bgImage, setBgImage] = useState<string | null>(null);
  const [seedHistory, setSeedHistory] = useState<number[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>(() => {
    if (typeof window === 'undefined') return [];
    try { return JSON.parse(localStorage.getItem('sx-favorites') || '[]'); } catch { return []; }
  });
  const [showGrid, setShowGrid] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const mobile = useIsMobile();

  // Sync URL → state when searchParams change (e.g. navigation from gallery)
  const lastApplied = useRef('');
  useEffect(() => {
    const qs = searchParams.toString();
    if (!qs || qs === lastApplied.current) return;
    lastApplied.current = qs;
    const p = paramsToState(qs);
    if (p.seed !== null && p.seed !== seed) setSeed(p.seed);
    if (p.mode && p.mode !== mode) setMode(p.mode);
    if (p.theme && p.theme !== themeName) setThemeName(p.theme);
    if (p.format && p.format !== format) setFormat(p.format);
    if (p.composition && p.composition !== composition) setComposition(p.composition);
    if (p.colorMix) {
      const c = p.colorMix;
      if (c.white !== colorMix.white || c.black !== colorMix.black ||
          c.emerald !== colorMix.emerald || c.purple !== colorMix.purple) {
        setColorMix(c);
      }
    }
    if (p.overlayText && p.overlayText !== overlayText) setOverlayText(p.overlayText);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Sync state → URL
  useEffect(() => {
    const qs = stateToParams({ seed, mode, theme: themeName, format, composition, colorMix, overlayText });
    lastApplied.current = qs;
    window.history.replaceState(null, '', '?' + qs);
  }, [seed, mode, themeName, format, composition, colorMix, overlayText]);

  useEffect(() => { localStorage.setItem('sx-favorites', JSON.stringify(favorites)); }, [favorites]);
  useEffect(() => { localStorage.setItem('sx-dark-mode', String(darkMode)); }, [darkMode]);

  const buildOptions = useCallback((s: number): RenderOptions => ({
    seed: s, mode, theme: themeName, format, colorMix, composition, overlayText,
  }), [mode, themeName, format, colorMix, composition, overlayText]);

  const doRender = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    requestAnimationFrame(() => {
      render(canvas, buildOptions(seed));
      // Draw directly onto mock canvases without resizing (avoids flicker from clearing)
      for (const ref of [mockCanvasRef, twitterCanvasRef]) {
        const target = ref.current;
        if (!target) continue;
        // Only resize if dimensions actually changed
        if (target.width !== canvas.width || target.height !== canvas.height) {
          target.width = canvas.width;
          target.height = canvas.height;
        }
        const tctx = target.getContext('2d');
        if (tctx) tctx.drawImage(canvas, 0, 0);
      }
      setBgImage(canvas.toDataURL('image/jpeg', 0.5));
    });
  }, [seed, buildOptions]);

  // Re-render when dependencies change or when returning from grid view
  useEffect(() => { doRender(); }, [doRender, showGrid]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.code === 'Space') { e.preventDefault(); randomize(); }
      if (e.code === 'ArrowRight') {
        e.preventDefault();
        setMode(m => { const i = MODES.findIndex(x => x.key === m); return MODES[(i + 1) % MODES.length].key; });
      }
      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setMode(m => { const i = MODES.findIndex(x => x.key === m); return MODES[(i - 1 + MODES.length) % MODES.length].key; });
      }
      if (e.code === 'ArrowUp') {
        e.preventDefault();
        setThemeName(t => { const i = THEME_LIST.findIndex(x => x.key === t); return THEME_LIST[(i - 1 + THEME_LIST.length) % THEME_LIST.length].key; });
      }
      if (e.code === 'ArrowDown') {
        e.preventDefault();
        setThemeName(t => { const i = THEME_LIST.findIndex(x => x.key === t); return THEME_LIST[(i + 1) % THEME_LIST.length].key; });
      }
      if (e.code === 'KeyZ' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); undoSeed(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedHistory]);

  const randomize = () => {
    setSeedHistory(h => [seed, ...h].slice(0, MAX_HISTORY));
    setSeed(Math.floor(Math.random() * 999983));
  };

  const undoSeed = () => {
    if (seedHistory.length === 0) return;
    const [prev, ...rest] = seedHistory;
    setSeedHistory(rest);
    setSeed(prev);
  };

  const applySeed = () => {
    const n = parseInt(seedInput, 10);
    if (!isNaN(n) && n >= 0) {
      setSeedHistory(h => [seed, ...h].slice(0, MAX_HISTORY));
      setSeed(n);
    }
  };

  const exportPng = () => {
    const { width, height } = FORMATS[format];
    const offscreen = document.createElement('canvas');
    offscreen.width = width;
    offscreen.height = height;
    render(offscreen, buildOptions(seed));
    offscreen.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `scholarxiv-${seed}-${mode}.png`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('PNG exported');
    }, 'image/png');
  };

  const exportWebp = () => {
    const { width, height } = FORMATS[format];
    const offscreen = document.createElement('canvas');
    offscreen.width = width;
    offscreen.height = height;
    render(offscreen, buildOptions(seed));
    offscreen.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `scholarxiv-${seed}-${mode}.webp`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('WebP exported');
    }, 'image/webp', 0.92);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };

  const shareImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      // Try native share first (mobile), then clipboard
      if (navigator.share) {
        try {
          const file = new File([blob], `scholarxiv-${seed}.png`, { type: 'image/png' });
          await navigator.share({ files: [file] });
          return;
        } catch { /* user cancelled or not supported */ }
      }
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showToast('Image copied to clipboard');
      } catch { /* clipboard not available */ }
    }, 'image/png');
  };

  const isFavorited = favorites.some(f => f.seed === seed && f.mode === mode && f.theme === themeName);

  const toggleFavorite = () => {
    if (isFavorited) {
      setFavorites(f => f.filter(fav => !(fav.seed === seed && fav.mode === mode && fav.theme === themeName)));
      showToast('Removed from favorites');
    } else {
      // Generate a small thumbnail
      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = 320;
      const ratio = FORMATS[format].height / FORMATS[format].width;
      thumbCanvas.height = Math.round(320 * ratio);
      render(thumbCanvas, buildOptions(seed));
      const thumbnail = thumbCanvas.toDataURL('image/jpeg', 0.6);
      setFavorites(f => [...f, {
        seed, mode, theme: themeName, format, composition, colorMix, overlayText,
        thumbnail, savedAt: Date.now(),
      }]);
      showToast('Saved to favorites');
    }
  };

  // --- Shell colors (independent of canvas theme) ---
  const lt = !darkMode; // light shell
  const s = {
    pageBg: lt ? '#f0f0f0' : '#060504',
    panelBg: lt ? '#f8f8f8' : '#0c0a08',
    fg: lt ? '#1a1a1a' : '#e0dcd4',
    muted: lt ? '#888' : '#5a5448',
    accent: '#40916c',
    pillBg: lt ? '#eee' : '#16130f',
    pillActiveBg: lt ? '#e0e0e0' : '#24201a',
    pillBorder: lt ? '#ccc' : '#2e2a22',
    separator: lt ? '#d4d4d4' : '#1e1a14',
    mockBg: lt ? '#fff' : '#0a0908',
    mockText: lt ? '#444' : '#7a7468',
    mockTextFaint: lt ? '#aaa' : '#3e3a34',
  };

  const pad = mobile ? '1rem' : '2rem';

  // --- Grid preview ---
  if (showGrid) {
    const gridSeeds = Array.from({ length: 9 }, (_, i) => (seed + i * 7919) % 999983);
    return (
      <div style={{
        background: s.pageBg, minHeight: '100vh', padding: pad,
        fontFamily: '"DM Mono", "Courier New", monospace', color: s.fg,
      }}>
        <div style={{ maxWidth: 1320, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.6rem', letterSpacing: '0.3em', color: s.muted, textTransform: 'uppercase' }}>
              GRID PREVIEW
            </span>
            <Btn label="BACK" onClick={() => setShowGrid(false)} bg={s.pillBg} border={s.pillBorder} color={s.fg} />
          </div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: mobile ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)',
            gap: '0.75rem',
          }}>
            {gridSeeds.map(gs => (
              <GridThumb key={gs} seed={gs} options={buildOptions(gs)}
                active={gs === seed}
                onClick={() => { setSeedHistory(h => [seed, ...h].slice(0, MAX_HISTORY)); setSeed(gs); setShowGrid(false); }}
                s={s} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      background: s.pageBg,
      minHeight: '100vh',
      display: 'flex',
      alignItems: mobile ? 'flex-start' : 'center',
      justifyContent: 'center',
      fontFamily: '"DM Mono", "Courier New", monospace',
      color: s.fg,
      padding: pad,
    }}>
      <style>{`@keyframes toast-in { from { opacity: 0; transform: translateX(-50%) translateY(10px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }`}</style>
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* Toast notification */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: '2rem', left: '50%', transform: 'translateX(-50%)',
          background: s.accent, color: lt ? '#1a1a1a' : '#0a0908',
          padding: '0.5rem 1.25rem', borderRadius: 8,
          fontSize: '0.6rem', fontFamily: '"DM Mono", "Courier New", monospace',
          letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 600,
          zIndex: 100, boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          animation: 'toast-in 0.2s ease-out',
        }}>
          {toast}
        </div>
      )}

      <div style={{
        display: 'flex',
        flexDirection: mobile ? 'column' : 'row',
        maxWidth: 1320,
        width: '100%',
        height: mobile ? 'auto' : 'calc(100vh - 4rem)',
        maxHeight: mobile ? 'none' : 'calc(100vh - 4rem)',
        background: s.panelBg,
        borderRadius: mobile ? 12 : 16,
        border: `1px solid ${s.separator}`,
        overflow: 'hidden',
      }}>

        {/* ===== PREVIEW ===== */}
        <div style={{
          flex: mobile ? '0 0 auto' : '1 1 58%',
          overflowY: 'auto',
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
        }}>
          {bgImage && (
            <div style={{
              position: 'absolute', inset: 0,
              backgroundImage: `url(${bgImage})`,
              backgroundSize: 'cover', backgroundPosition: 'center',
              opacity: 0.06, pointerEvents: 'none',
            }} />
          )}
          <div style={{
            flex: 1, padding: pad,
            display: 'flex', flexDirection: 'column',
            gap: mobile ? '1rem' : '1.5rem',
            justifyContent: format !== 'blog' ? 'center' : 'flex-start',
            alignItems: format !== 'blog' ? 'center' : 'stretch',
            position: 'relative',
          }}>

            {format === 'blog' && (
              <BlogMockup canvasRef={mockCanvasRef} s={s} mobile={mobile} lt={lt} />
            )}

            {(format === 'og' || format === 'telegram') && (
              <TwitterMockup canvasRef={twitterCanvasRef} s={s} mobile={mobile} lt={lt} />
            )}

            {format === 'instagram' && (
              <InstagramMockup canvasRef={mockCanvasRef} s={s} mobile={mobile} lt={lt} />
            )}

            <div style={{
              fontSize: '0.5rem', color: s.muted, textAlign: 'center', letterSpacing: '0.15em',
            }}>
              SEED {seed} &middot; {mode.toUpperCase()} &middot; {themeName.toUpperCase()}
              {' '}&middot; SPACE=random &middot; ARROWS=cycle
            </div>
          </div>
        </div>

        {/* SEPARATOR */}
        {mobile
          ? <div style={{ height: 1, background: s.separator, flexShrink: 0 }} />
          : <div style={{ width: 1, background: s.separator, flexShrink: 0 }} />
        }

        {/* ===== CONTROLS ===== */}
        <div style={{
          flex: mobile ? '0 0 auto' : '0 0 340px',
          padding: mobile ? '1.25rem 1rem' : '2rem 1.5rem',
          display: 'flex', flexDirection: 'column', gap: '0.25rem',
          overflowY: 'auto',
        }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            marginBottom: mobile ? '0.5rem' : '1rem',
          }}>
            <span style={{
              fontSize: '0.6rem', letterSpacing: '0.3em',
              textTransform: 'uppercase', color: s.muted,
            }}>CONFIGURATION</span>
            <button onClick={() => setDarkMode(d => !d)} style={{
              background: s.pillBg, border: `1px solid ${s.pillBorder}`,
              color: s.fg, padding: '0.25rem 0.5rem', fontSize: '0.5rem',
              fontFamily: '"DM Mono", "Courier New", monospace',
              letterSpacing: '0.08em', cursor: 'pointer', borderRadius: 3,
            }}>{darkMode ? '\u263E DARK' : '\u263C LIGHT'}</button>
          </div>

          <SectionLabel text="MODE" color={s.muted} />
          <PillRow>
            {MODES.map(m => (
              <Pill key={m.key} label={m.label} active={mode === m.key}
                onClick={() => setMode(m.key)} {...s} />
            ))}
          </PillRow>

          <SectionLabel text="THEME" color={s.muted} />
          <PillRow>
            {THEME_LIST.map(t => (
              <Pill key={t.key} label={t.label} active={themeName === t.key}
                onClick={() => setThemeName(t.key)} {...s} />
            ))}
          </PillRow>

          <SectionLabel text="COMPOSITION" color={s.muted} />
          <PillRow>
            {COMP_LIST.map(c => (
              <Pill key={c.key} label={c.label} active={composition === c.key}
                onClick={() => setComposition(c.key)} {...s} />
            ))}
          </PillRow>

          <SectionLabel text="FORMAT" color={s.muted} />
          <PillRow>
            {FORMAT_LIST.map(f => (
              <Pill key={f.key} label={`${f.label} ${f.desc}`} active={format === f.key}
                onClick={() => setFormat(f.key)} {...s} />
            ))}
          </PillRow>

          <SectionLabel text="COLOR MIX" color={s.muted} />
          <ColorSlider label="WHITE" value={colorMix.white}
            onChange={v => setColorMix(m => ({ ...m, white: v }))}
            activeColor="#d0d0d0" muted={s.muted} pillBg={s.pillBg} pillBorder={s.pillBorder} fg={s.fg} />
          <ColorSlider label="BLACK" value={colorMix.black}
            onChange={v => setColorMix(m => ({ ...m, black: v }))}
            activeColor="#555" muted={s.muted} pillBg={s.pillBg} pillBorder={s.pillBorder} fg={s.fg} />
          <ColorSlider label="EMERALD" value={colorMix.emerald}
            onChange={v => setColorMix(m => ({ ...m, emerald: v }))}
            activeColor="#40916c" muted={s.muted} pillBg={s.pillBg} pillBorder={s.pillBorder} fg={s.fg} />
          <ColorSlider label="PURPLE" value={colorMix.purple}
            onChange={v => setColorMix(m => ({ ...m, purple: v }))}
            activeColor="#9d6ec1" muted={s.muted} pillBg={s.pillBg} pillBorder={s.pillBorder} fg={s.fg} />

          <SectionLabel text="OVERLAY TEXT" color={s.muted} />
          <input
            type="text" value={overlayText}
            onChange={e => setOverlayText(e.target.value)}
            style={{
              background: s.pillBg, border: `1px solid ${s.pillBorder}`,
              color: s.fg, padding: '0.35rem 0.5rem', fontSize: '0.6rem',
              fontFamily: 'inherit', width: '100%', borderRadius: 4,
              outline: 'none', marginBottom: '0.5rem', boxSizing: 'border-box',
            }}
          />

          <SectionLabel text="SEED" color={s.muted} />
          <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
            <input
              type="number" placeholder={String(seed)} value={seedInput}
              onChange={e => setSeedInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && applySeed()}
              style={{
                background: s.pillBg, border: `1px solid ${s.pillBorder}`,
                color: s.fg, padding: '0.35rem 0.5rem', fontSize: '0.6rem',
                fontFamily: 'inherit', width: 80, borderRadius: 4, outline: 'none',
              }}
            />
            <Btn label="SET" onClick={applySeed} bg={s.pillBg} border={s.pillBorder} color={s.fg} />
            <Btn label="RANDOM" onClick={randomize} bg={s.accent} border={s.accent}
              color={lt ? '#1a1a1a' : '#0a0908'} />
            {seedHistory.length > 0 && (
              <Btn label="UNDO" onClick={undoSeed} bg={s.pillBg} border={s.pillBorder} color={s.fg} />
            )}
            <button onClick={toggleFavorite} title={isFavorited ? 'Remove from favorites' : 'Save to favorites'}
              style={{
                background: isFavorited ? s.accent : s.pillBg,
                border: `1px solid ${isFavorited ? s.accent : s.pillBorder}`,
                color: isFavorited ? (lt ? '#1a1a1a' : '#0a0908') : s.fg,
                padding: '0.2rem 0.5rem', fontSize: '0.75rem',
                cursor: 'pointer', borderRadius: 3, lineHeight: 1,
              }}
            >{'\u2605'}</button>
          </div>

          {/* Seed history */}
          {seedHistory.length > 0 && (
            <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
              {seedHistory.slice(0, 8).map((hs, i) => (
                <button key={i} onClick={() => {
                  setSeedHistory(h => [seed, ...h.filter((_, idx) => idx !== i)].slice(0, MAX_HISTORY));
                  setSeed(hs);
                }} style={{
                  background: s.pillBg, border: `1px solid ${s.pillBorder}`,
                  color: s.muted, padding: '0.15rem 0.35rem', fontSize: '0.4rem',
                  fontFamily: 'inherit', cursor: 'pointer', borderRadius: 3,
                }}>{hs}</button>
              ))}
            </div>
          )}

          {/* Actions */}
          <div style={{ marginTop: mobile ? '0.5rem' : 'auto', paddingTop: mobile ? 0 : '0.75rem',
            display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <button onClick={exportPng} style={{
              width: '100%', background: s.accent, border: 'none',
              color: lt ? '#1a1a1a' : '#0a0908',
              padding: '0.55rem', fontSize: '0.55rem', fontFamily: 'inherit',
              letterSpacing: '0.2em', textTransform: 'uppercase',
              cursor: 'pointer', borderRadius: 6, fontWeight: 600,
            }}>EXPORT PNG</button>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <Btn label="WEBP" onClick={exportWebp} bg={s.pillBg} border={s.pillBorder} color={s.fg} />
              <Btn label="SHARE" onClick={shareImage}
                bg={s.pillBg} border={s.pillBorder} color={s.fg} />
              <Btn label="GRID" onClick={() => setShowGrid(true)} bg={s.pillBg} border={s.pillBorder} color={s.fg} />
              <Link href="/header-generator/gallery" style={{
                background: s.pillBg, border: `1px solid ${s.pillBorder}`, color: s.fg,
                padding: '0.3rem 0.6rem', fontSize: '0.5rem',
                fontFamily: '"DM Mono", "Courier New", monospace',
                letterSpacing: '0.12em', textTransform: 'uppercase',
                textDecoration: 'none', borderRadius: 3,
                display: 'inline-flex', alignItems: 'center',
              }}>{favorites.length > 0 ? `SAVED (${favorites.length})` : 'SAVED'}</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
