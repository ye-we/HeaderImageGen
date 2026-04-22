import { useRef, useEffect } from 'react';
import { render, type RenderOptions } from './render';

export function GridThumb({ seed, options, active, onClick, s }: {
  seed: number; options: RenderOptions; active: boolean;
  onClick: () => void; s: Record<string, string>;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    render(canvas, options);
  }, [options]);

  return (
    <button onClick={onClick} style={{
      background: s.panelBg, border: `2px solid ${active ? s.accent : s.separator}`,
      borderRadius: 8, overflow: 'hidden', cursor: 'pointer', padding: 0,
      display: 'flex', flexDirection: 'column',
    }}>
      <canvas ref={ref} style={{ display: 'block', width: '100%', height: 'auto' }} />
      <div style={{
        padding: '0.35rem', fontSize: '0.45rem', color: s.muted,
        textAlign: 'center', fontFamily: '"DM Mono", monospace',
      }}>{seed}</div>
    </button>
  );
}

export function SectionLabel({ text, color }: { text: string; color: string }) {
  return (
    <div style={{
      fontSize: '0.5rem', letterSpacing: '0.2em', color,
      textTransform: 'uppercase', marginTop: '0.75rem', marginBottom: '0.35rem',
    }}>{text}</div>
  );
}

export function PillRow({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginBottom: '0.25rem' }}>
      {children}
    </div>
  );
}

export function Pill({ label, active, onClick, accent, pillBg, pillActiveBg, pillBorder, fg }: {
  label: string; active: boolean; onClick: () => void;
  accent: string; pillBg: string; pillActiveBg: string; pillBorder: string; fg: string;
  [k: string]: unknown;
}) {
  return (
    <button onClick={onClick} style={{
      background: active ? pillActiveBg : pillBg,
      border: `1px solid ${active ? accent : pillBorder}`,
      color: active ? accent : fg,
      padding: '0.25rem 0.5rem', fontSize: '0.5rem',
      fontFamily: '"DM Mono", "Courier New", monospace',
      letterSpacing: '0.08em', textTransform: 'uppercase',
      cursor: 'pointer', borderRadius: 3, transition: 'all 0.15s',
    }}>{label}</button>
  );
}

export function ColorSlider({ label, value, onChange, activeColor, muted, pillBg, pillBorder, fg }: {
  label: string; value: number; onChange: (v: number) => void;
  activeColor: string; muted: string; pillBg: string; pillBorder: string; fg: string;
}) {
  const active = value > 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}>
      <button onClick={() => onChange(value > 0 ? 0 : 50)} style={{
        background: active ? activeColor + '20' : pillBg,
        border: `1px solid ${active ? activeColor : pillBorder}`,
        color: active ? activeColor : fg,
        padding: '0.2rem 0.35rem', fontSize: '0.45rem',
        fontFamily: '"DM Mono", "Courier New", monospace',
        letterSpacing: '0.08em', textTransform: 'uppercase',
        cursor: 'pointer', borderRadius: 3, transition: 'all 0.15s',
        width: 30, textAlign: 'center',
      }}>{active ? 'ON' : 'OFF'}</button>
      <span style={{
        fontSize: '0.5rem', letterSpacing: '0.1em', color: active ? fg : muted,
        width: 52, textTransform: 'uppercase', flexShrink: 0,
      }}>{label}</span>
      <input type="range" min={0} max={100} value={value}
        onChange={e => onChange(Number(e.target.value))}
        style={{ flex: 1, minWidth: 60, accentColor: activeColor, opacity: active ? 1 : 0.3 }} />
      <span style={{
        fontSize: '0.5rem', color: active ? activeColor : muted,
        width: 22, textAlign: 'right', fontFamily: '"DM Mono", monospace',
      }}>{value}</span>
    </div>
  );
}

export function Btn({ label, onClick, bg, border, color }: {
  label: string; onClick: () => void; bg: string; border: string; color: string;
}) {
  return (
    <button onClick={onClick} style={{
      background: bg, border: `1px solid ${border}`, color,
      padding: '0.3rem 0.6rem', fontSize: '0.5rem',
      fontFamily: '"DM Mono", "Courier New", monospace',
      letterSpacing: '0.12em', textTransform: 'uppercase',
      cursor: 'pointer', borderRadius: 3,
    }}>{label}</button>
  );
}
