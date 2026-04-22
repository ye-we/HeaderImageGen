'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { render } from '@/components/HeaderGenerator/render';
import type { ModeName } from '@/components/HeaderGenerator/lib/palettes';

const MODES: ModeName[] = ['attractor', 'warp', 'interference', 'mosaic', 'fracture', 'erosion'];

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [bgLayers, setBgLayers] = useState<{ url: string; seed: number }[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  // Generate backgrounds: once on mount, then every 12s
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const makeBg = () => {
      const seed = Math.floor(Math.random() * 999983);
      const mode = MODES[seed % MODES.length];
      render(canvas, {
        seed, mode, theme: 'Obsidian', format: 'og',
        colorMix: { white: 60, black: 40, emerald: 30, purple: 0 },
        composition: 'full', overlayText: '',
      });
      const url = canvas.toDataURL('image/jpeg', 0.7);
      setBgLayers(prev => [...prev.slice(-1), { url, seed }]);
    };

    makeBg();
    const interval = setInterval(makeBg, 12000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        router.push(searchParams.get('from') || '/header-generator');
      } else {
        setError('Invalid password');
      }
    } catch {
      setError('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const currentSeed = bgLayers[bgLayers.length - 1]?.seed ?? 0;

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: '"DM Mono", "Courier New", monospace',
      color: '#e0dcd4',
      position: 'relative',
      overflow: 'hidden',
      background: '#000',
    }}>
      <style>{`
        @keyframes fade-in { from { opacity: 0; } to { opacity: 0.4; } }
        @keyframes float-up {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .login-input::placeholder { color: rgba(255, 255, 255, 0.3); }
        .login-input:focus { border-bottom-color: #ffffff !important; }
      `}</style>

      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* Crossfading background layers */}
      {bgLayers.map((layer, i) => (
        <div key={layer.seed} style={{
          position: 'absolute', inset: 0,
          backgroundImage: `url(${layer.url})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: 0,
          animation: 'fade-in 2s ease-in-out forwards',
          zIndex: i,
        }} />
      ))}

      {/* Dark overlay */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 10,
        background: 'rgba(0, 0, 0, 0.4)',
      }} />

      {/* Content */}
      <div style={{
        position: 'relative', zIndex: 20,
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        animation: 'float-up 0.8s ease-out',
        padding: '2rem',
      }}>
        {/* Brand */}
        <div style={{
          fontSize: '1.8rem', letterSpacing: '0.4em',
          color: '#ffffff', marginBottom: '3.5rem',
          fontWeight: 300,
        }}>
          VISARXIV
        </div>

        <form onSubmit={handleSubmit} style={{
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', gap: '1.25rem',
            width: '100%', maxWidth: 280,
          }}>
            <input
              className="login-input"
              type="password"
              value={password}
              onChange={e => { setPassword(e.target.value); setError(''); }}
              autoFocus
              placeholder="access key"
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                borderBottom: '1px solid rgba(255, 255, 255, 0.25)',
                color: '#ffffff',
                padding: '0.6rem 0',
                fontSize: '0.85rem',
                fontFamily: 'inherit',
                outline: 'none',
                textAlign: 'center',
                letterSpacing: '0.15em',
                transition: 'border-color 0.3s',
              }}
            />

            {error && (
              <div style={{
                fontSize: '0.5rem', color: '#e05050',
                letterSpacing: '0.1em',
              }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !password}
              style={{
                background: loading || !password ? 'transparent' : '#ffffff',
                border: `1px solid ${loading || !password ? 'rgba(255,255,255,0.2)' : '#ffffff'}`,
                color: loading || !password ? 'rgba(255,255,255,0.3)' : '#000000',
                padding: '0.55rem 2.5rem',
                fontSize: '0.5rem',
                fontFamily: 'inherit',
                letterSpacing: '0.3em',
                textTransform: 'uppercase',
                cursor: loading || !password ? 'default' : 'pointer',
                borderRadius: 4,
                fontWeight: 600,
                transition: 'all 0.3s',
                width: '100%',
              }}
            >
              {loading ? 'VERIFYING' : 'ENTER'}
            </button>
          </form>

        {/* Seed */}
        <div style={{
          position: 'fixed', bottom: '1.5rem',
          fontSize: '0.38rem', color: '#1e1a14',
          letterSpacing: '0.25em',
        }}>
          {currentSeed}
        </div>
      </div>
    </div>
  );
}
