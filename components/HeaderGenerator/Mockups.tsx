import type { RefObject } from 'react';

interface MockupProps {
  s: Record<string, string>;
  mobile: boolean;
  lt: boolean;
}

export function BlogMockup({ canvasRef, s, mobile, lt }: MockupProps & {
  canvasRef: RefObject<HTMLCanvasElement | null>;
}) {
  return (
    <div style={{
      background: s.mockBg, borderRadius: mobile ? 8 : 10,
      border: `1px solid ${s.separator}`, overflow: 'hidden',
    }}>
      <canvas ref={canvasRef}
        style={{ display: 'block', width: '100%', height: 'auto' }} />
      <div style={{ padding: mobile ? '1rem' : '1.5rem 2rem 2rem' }}>
        <div style={{
          fontSize: mobile ? '0.45rem' : '0.5rem', color: s.mockTextFaint,
          marginBottom: '0.75rem', letterSpacing: '0.1em',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}>
          ScholarXiv &nbsp;/&nbsp; Research &nbsp;/&nbsp; Machine Learning
        </div>
        <div style={{
          display: 'flex', gap: '0.75rem', alignItems: 'center',
          marginBottom: '0.65rem', flexWrap: 'wrap',
        }}>
          <span style={{
            fontSize: mobile ? '0.45rem' : '0.5rem', color: s.accent,
            textTransform: 'uppercase', letterSpacing: '0.15em', fontWeight: 600,
          }}>RESEARCH ARTICLE</span>
          <span style={{ fontSize: mobile ? '0.45rem' : '0.5rem', color: s.mockTextFaint }}>
            December 12, 2024
          </span>
        </div>
        <div style={{
          fontSize: mobile ? '0.85rem' : '1.1rem', fontWeight: 700, color: s.fg,
          lineHeight: 1.3, marginBottom: '0.75rem',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}>
          Attention Mechanisms in Sparse Transformer Architectures: A Locality-Sensitive Approach
        </div>
        <div style={{
          fontSize: mobile ? '0.55rem' : '0.6rem', color: s.mockText,
          marginBottom: '1rem', fontFamily: 'system-ui, -apple-system, sans-serif',
        }}>
          Yichen Zhang, Amara Okafor, Luis Herrera &middot; Stanford University
        </div>
        <div style={{
          fontSize: mobile ? '0.58rem' : '0.65rem', color: s.mockText,
          lineHeight: 1.7, marginBottom: '1rem',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}>
          We present a novel approach to computing self-attention in linear time by exploiting
          structured sparsity patterns derived from locality-sensitive hashing. Our method achieves
          comparable perplexity to dense attention on language modeling benchmarks while reducing
          memory consumption by 4.2x on sequences of length 16,384.
        </div>
        <div style={{
          display: 'flex', gap: '0.4rem', flexWrap: 'wrap',
          alignItems: 'center', marginBottom: '1rem',
        }}>
          {['Transformers', 'Attention', 'Efficiency', 'NLP'].map(tag => (
            <span key={tag} style={{
              fontSize: '0.45rem', color: s.mockText,
              padding: '0.2rem 0.5rem', borderRadius: 3,
              border: `1px solid ${s.separator}`,
              textTransform: 'uppercase', letterSpacing: '0.08em',
            }}>{tag}</span>
          ))}
        </div>
        <div style={{
          borderTop: `1px solid ${s.separator}`, paddingTop: '0.75rem',
          display: 'flex', gap: mobile ? '0.75rem' : '1.5rem', flexWrap: 'wrap',
          fontSize: '0.48rem', color: s.mockTextFaint,
          textTransform: 'uppercase', letterSpacing: '0.1em',
        }}>
          <span>arXiv:2412.08901</span>
          <span>14 pages</span>
          <span>23 citations</span>
          <span>PDF available</span>
        </div>
      </div>
    </div>
  );
}

export function TwitterMockup({ canvasRef, s, mobile, lt }: MockupProps & {
  canvasRef: RefObject<HTMLCanvasElement | null>;
}) {
  return (
    <div style={{
      background: s.mockBg, borderRadius: mobile ? 8 : 10,
      border: `1px solid ${s.separator}`, overflow: 'hidden',
      width: '100%', maxWidth: 480,
    }}>
      <div style={{ padding: '0.85rem 1rem 0.5rem', display: 'flex', gap: '0.6rem' }}>
        <div style={{
          width: mobile ? 28 : 32, height: mobile ? 28 : 32, borderRadius: '50%',
          background: s.accent, flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.55rem', fontWeight: 700,
          color: lt ? '#1a1a1a' : '#0a0908',
        }}>SX</div>
        <div>
          <div style={{
            fontSize: mobile ? '0.6rem' : '0.7rem', fontWeight: 600, color: s.fg,
            fontFamily: 'system-ui, -apple-system, sans-serif', lineHeight: 1.3,
          }}>ScholarXiv</div>
          <div style={{
            fontSize: '0.55rem', color: s.mockTextFaint,
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}>@scholarxiv</div>
        </div>
      </div>
      <div style={{
        padding: '0.25rem 1rem 0.75rem',
        fontSize: mobile ? '0.6rem' : '0.7rem', color: s.fg,
        lineHeight: 1.5, fontFamily: 'system-ui, -apple-system, sans-serif',
      }}>
        New research: Sparse attention that scales linearly while matching dense
        transformer quality. 4.2x memory reduction on 16K sequences.
        <br /><span style={{ color: s.accent }}>#MachineLearning #Transformers #AI</span>
      </div>
      <div style={{
        margin: '0 1rem 0.75rem', borderRadius: 10,
        border: `1px solid ${s.separator}`, overflow: 'hidden',
      }}>
        <canvas ref={canvasRef}
          style={{ display: 'block', width: '100%', height: 'auto' }} />
        <div style={{ padding: '0.6rem 0.75rem' }}>
          <div style={{
            fontSize: '0.48rem', color: s.mockTextFaint,
            textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.2rem',
          }}>scholarxiv.com</div>
          <div style={{
            fontSize: mobile ? '0.58rem' : '0.65rem', fontWeight: 600, color: s.fg,
            fontFamily: 'system-ui, -apple-system, sans-serif',
            lineHeight: 1.3, marginBottom: '0.15rem',
          }}>Attention Mechanisms in Sparse Transformer Architectures</div>
          <div style={{
            fontSize: '0.52rem', color: s.mockText,
            fontFamily: 'system-ui, -apple-system, sans-serif', lineHeight: 1.4,
          }}>A locality-sensitive approach to linear-time self-attention</div>
        </div>
      </div>
      <div style={{
        padding: '0.5rem 1rem 0.85rem',
        borderTop: `1px solid ${s.separator}`,
        display: 'flex', gap: mobile ? '1rem' : '2rem', flexWrap: 'wrap',
        fontSize: '0.5rem', color: s.mockTextFaint,
      }}>
        <span>12:34 PM &middot; Dec 12, 2024</span>
        <span>42 Reposts</span>
        <span>187 Likes</span>
      </div>
    </div>
  );
}

export function InstagramMockup({ canvasRef, s, mobile, lt }: MockupProps & {
  canvasRef: RefObject<HTMLCanvasElement | null>;
}) {
  return (
    <div style={{
      background: s.mockBg, borderRadius: mobile ? 8 : 10,
      border: `1px solid ${s.separator}`, overflow: 'hidden',
      width: '100%', maxWidth: 420,
    }}>
      {/* IG header */}
      <div style={{
        padding: '0.6rem 0.75rem', display: 'flex', gap: '0.5rem',
        alignItems: 'center', borderBottom: `1px solid ${s.separator}`,
      }}>
        <div style={{
          width: 26, height: 26, borderRadius: '50%',
          background: s.accent, flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.45rem', fontWeight: 700,
          color: lt ? '#1a1a1a' : '#0a0908',
        }}>SX</div>
        <div>
          <div style={{
            fontSize: '0.6rem', fontWeight: 600, color: s.fg,
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}>scholarxiv</div>
          <div style={{
            fontSize: '0.45rem', color: s.mockTextFaint,
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}>Research Platform</div>
        </div>
      </div>
      {/* Square image */}
      <canvas ref={canvasRef}
        style={{ display: 'block', width: '100%', height: 'auto' }} />
      {/* IG actions */}
      <div style={{
        padding: '0.5rem 0.75rem', display: 'flex', gap: '1rem',
        fontSize: '0.7rem', color: s.fg,
      }}>
        <span>{'\u2661'}</span>
        <span>{'\u25EC'}</span>
        <span style={{ marginLeft: 'auto' }}>{'\u2630'}</span>
      </div>
      {/* IG caption */}
      <div style={{ padding: '0 0.75rem 0.75rem' }}>
        <div style={{
          fontSize: '0.55rem', color: s.fg, lineHeight: 1.5,
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}>
          <span style={{ fontWeight: 600 }}>visarxiv </span>
          New research: Sparse attention that scales linearly. 4.2x memory reduction on 16K sequences.
          <br />
          <span style={{ color: s.accent }}>#MachineLearning #Research #AI #Transformers</span>
        </div>
        <div style={{
          fontSize: '0.45rem', color: s.mockTextFaint,
          marginTop: '0.35rem',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}>December 12, 2024</div>
      </div>
    </div>
  );
}
