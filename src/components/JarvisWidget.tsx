import { ExternalLink, Maximize2, Minimize2, RotateCw, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { JARVIS_URL } from '../data/portfolioData';

interface JarvisWidgetProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

const POS_KEY = 'jarvis_cutebot_anchor_v3';

export function JarvisWidget({ isOpen, onToggle, onClose }: JarvisWidgetProps) {
  const rigRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef({
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    origRight: 18,
    origBottom: 18,
  });

  const [botPos, setBotPos] = useState<{ right: number; bottom: number } | null>(() => {
    try {
      const raw = localStorage.getItem(POS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { right?: number; bottom?: number };
        if (typeof parsed.right === 'number' && typeof parsed.bottom === 'number') {
          return { right: parsed.right, bottom: parsed.bottom };
        }
      }
    } catch {
      // Ignore invalid saved position
    }
    return null;
  });

  const [expanded, setExpanded] = useState(false);
  const [frameKey, setFrameKey] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [hovered, setHovered] = useState(false);

  const bodyTiltRef = useRef<HTMLDivElement | null>(null);
  const eyesRef = useRef<HTMLDivElement | null>(null);
  const mouthRef = useRef<HTMLDivElement | null>(null);
  const centerRef = useRef<{ cx: number; cy: number }>({ cx: 0, cy: 0 });

  const updateCenter = useCallback(() => {
    const el = rigRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    centerRef.current = {
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
    };
  }, []);

  useEffect(() => {
    updateCenter();
  }, [botPos, updateCenter]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    updateCenter();
    let rafId = 0;
    let mouseX = 0;
    let mouseY = 0;

    const applyTilt = () => {
      rafId = 0;
      const { cx, cy } = centerRef.current;
      if (cx === 0 && cy === 0) return;
      const dx = mouseX - cx;
      const dy = mouseY - cy;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const normX = dx / Math.max(220, dist);
      const normY = dy / Math.max(220, dist);

      const rx = Math.max(-14, Math.min(14, -normY * 14));
      const ry = Math.max(-18, Math.min(18, normX * 18));
      const ex = Math.max(-3.2, Math.min(3.2, normX * 3.2));
      const ey = Math.max(-2.2, Math.min(2.2, normY * 2.2));

      if (bodyTiltRef.current) {
        bodyTiltRef.current.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      }
      if (eyesRef.current) {
        eyesRef.current.style.transform = `translate3d(${(ex * 0.55).toFixed(2)}px, ${(ey * 0.55).toFixed(2)}px, 0)`;
      }
      if (mouthRef.current) {
        mouthRef.current.style.transform = `translate3d(${(ex * 0.35).toFixed(2)}px, ${(ey * 0.35).toFixed(2)}px, 0)`;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyTilt);
      }
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('resize', updateCenter, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', updateCenter);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [updateCenter]);

  const clampAnchor = useCallback((right: number, bottom: number) => {
    const margin = 10;
    const width = rigRef.current?.offsetWidth ?? 44;
    const height = rigRef.current?.offsetHeight ?? 50;
    return {
      right: Math.max(margin, Math.min(right, window.innerWidth - width - margin)),
      bottom: Math.max(margin, Math.min(bottom, window.innerHeight - height - margin)),
    };
  }, []);

  useEffect(() => {
    const onResize = () => {
      setBotPos((prev) => (prev ? clampAnchor(prev.right, prev.bottom) : null));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [clampAnchor]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const state = dragStateRef.current;
      if (!state.dragging) return;
      const dx = e.clientX - state.startX;
      const dy = e.clientY - state.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) state.moved = true;
      if (state.moved) {
        setBotPos(clampAnchor(state.origRight - dx, state.origBottom - dy));
      }
    };

    const onPointerUp = () => {
      const state = dragStateRef.current;
      if (!state.dragging) return;
      state.dragging = false;
      rigRef.current?.classList.remove('dragging');
      if (state.moved && rigRef.current) {
        const rect = rigRef.current.getBoundingClientRect();
        const right = Math.max(10, window.innerWidth - rect.right);
        const bottom = Math.max(10, window.innerHeight - rect.bottom);
        try {
          localStorage.setItem(POS_KEY, JSON.stringify({ right, bottom }));
        } catch {
          // Ignore storage error
        }
      } else {
        onToggle();
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [clampAnchor, onToggle]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    dragStateRef.current = {
      dragging: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origRight: window.innerWidth - rect.right,
      origBottom: window.innerHeight - rect.bottom,
    };
    e.currentTarget.classList.add('dragging');
  };

  return (
    <>
      {isOpen && (
        <div
          role="dialog"
          aria-label="J.A.R.V.I.S. AI assistant"
          className={`jarvis-panel fixed z-50 flex flex-col overflow-hidden transition-all duration-200 ${
            expanded
              ? 'inset-4 sm:inset-6'
              : 'right-4 bottom-20 left-4 h-[70vh] sm:right-6 sm:bottom-22 sm:left-auto sm:h-[540px] sm:w-[390px]'
          }`}
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-900/10 bg-gradient-to-b from-cyan-500/10 to-transparent px-4 py-3">
            <div className="min-w-0">
              <div className="font-display text-[13.5px] font-semibold text-[#101522]">
                J.A.R.V.I.S. AI
              </div>
              <div className="font-mono-code truncate text-[10px] text-[#5f6878]">
                jarvis.ashutoshsingh.online
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setLoaded(false);
                  setFrameKey((k) => k + 1);
                }}
                aria-label="Reload J.A.R.V.I.S."
                title="Reload"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#5f6878] hover:bg-slate-900/5 hover:text-[#101522]"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                aria-label={expanded ? 'Compact view' : 'Expand view'}
                title={expanded ? 'Compact' : 'Expand'}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#5f6878] hover:bg-slate-900/5 hover:text-[#101522]"
              >
                {expanded ? (
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>

              <a
                href={JARVIS_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open J.A.R.V.I.S. in new tab"
                title="Open in new tab"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#5f6878] hover:bg-slate-900/5 hover:text-[#101522]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close J.A.R.V.I.S."
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#5f6878] hover:bg-slate-900/5 hover:text-[#101522]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="relative flex-1 bg-slate-950">
            {!loaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950 p-6 text-center">
                <p className="font-display text-sm font-semibold text-white">
                  Connecting to J.A.R.V.I.S.
                </p>
                <p className="font-mono-code text-xs text-slate-400">
                  jarvis.ashutoshsingh.online
                </p>
              </div>
            )}
            <iframe
              key={frameKey}
              title="J.A.R.V.I.S. Live Assistant"
              src={JARVIS_URL}
              allow="microphone; camera; clipboard-write; autoplay"
              onLoad={() => setLoaded(true)}
              className="relative z-10 h-full w-full border-0"
            />
          </div>
        </div>
      )}

      {/* Draggable Half-Size 8D Kawaii Cutebot Assistant */}
      <div
        ref={rigRef}
        role="button"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
        title="Ask J.A.R.V.I.S. (tap to open, drag to move)"
        aria-label={isOpen ? 'Close J.A.R.V.I.S.' : 'Ask J.A.R.V.I.S.'}
        style={
          botPos
            ? {
                right: `${botPos.right}px`,
                bottom: `${botPos.bottom}px`,
              }
            : undefined
        }
        className="jarvis-cutebot-rig group"
      >
        {/* Tiny playful speech pill on hover */}
        <span className="font-mono-code pointer-events-none absolute -top-6 right-0 whitespace-nowrap rounded-full border border-white/85 bg-white/88 px-2 py-0.5 text-[8px] font-semibold text-[#0b8ea6] opacity-0 shadow-sm backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100">
          Hi! Ask me
        </span>

        {/* Soft hovering shadow */}
        <div
          className="cutebot-ground-shadow pointer-events-none absolute bottom-0 left-1/2 h-1.5 w-7 rounded-full bg-slate-900/25 blur-[2px]"
          aria-hidden="true"
        />

        <div
          ref={bodyTiltRef}
          className="cutebot-float-body"
        >
          {/* 8D Micro Orbital Halos */}
          <div className="cutebot-halo-1" aria-hidden="true" />
          <div className="cutebot-halo-2" aria-hidden="true" />

          {/* Tiny floating kawaii sparkles */}
          <span
            aria-hidden="true"
            className="cutebot-sparkle pointer-events-none absolute top-1 -left-1 text-[7px] text-[#38bdf8] drop-shadow-[0_0_4px_rgba(56,189,248,0.9)]"
          >
            ✦
          </span>
          <span
            aria-hidden="true"
            className="cutebot-sparkle pointer-events-none absolute top-3 -right-1 text-[6px] text-[#a855f7] drop-shadow-[0_0_4px_rgba(168,85,247,0.85)]"
            style={{ animationDelay: '0.9s' }}
          >
            ✦
          </span>

          {/* Bouncy Glowing Bobble Antenna */}
          <div className="cutebot-antenna-bob pointer-events-none absolute top-0 left-1/2 flex flex-col items-center">
            <span className="h-[5px] w-[5px] rounded-full bg-gradient-to-tr from-[#38bdf8] to-[#a5f3fc] shadow-[0_0_7px_rgba(56,189,248,0.95)]" />
            <span className="h-[4px] w-[1.5px] rounded-full bg-slate-400/75" />
          </div>

          {/* Chibi Big Rounded Pearl Head (36x29) */}
          <div
            className="cutebot-head pointer-events-none absolute top-[8px] left-1/2 h-[29px] w-[36px] rounded-[14px]"
            style={{ transform: 'translateX(-50%) translateZ(14px)' }}
          >
            {/* Cute Pastel-Cyan Pod Ears */}
            <span className="absolute top-1/2 -left-[4px] h-3 w-[4px] -translate-y-1/2 rounded-l-full border border-white/85 bg-gradient-to-b from-[#67e8f9] to-[#0b8ea6] shadow-[0_0_6px_rgba(56,189,248,0.75)]" />
            <span className="absolute top-1/2 -right-[4px] h-3 w-[4px] -translate-y-1/2 rounded-r-full border border-white/85 bg-gradient-to-b from-[#67e8f9] to-[#0b8ea6] shadow-[0_0_6px_rgba(56,189,248,0.75)]" />

            {/* Glossy Dark Obsidian Kawaii Visor */}
            <div className="cutebot-visor relative mx-auto mt-[4px] flex h-[20px] w-[28px] flex-col items-center justify-center overflow-hidden rounded-[9px]">
              {/* Visor specular glint */}
              <div className="pointer-events-none absolute -top-1.5 -left-1.5 h-3.5 w-7 rotate-[-14deg] rounded-full bg-white/15 blur-[0.6px]" />

              {/* Starry Cursor-Tracking Eyes */}
              <div
                ref={eyesRef}
                className="flex items-center gap-[5px]"
              >
                {hovered || isOpen ? (
                  <>
                    {/* Ultra-happy smiling curved eyes (^ ^) */}
                    <span className="h-[4px] w-[6px] rounded-t-full border-t-[2px] border-r-[1px] border-l-[1px] border-[#67e8f9] drop-shadow-[0_0_4px_rgba(103,232,249,0.95)]" />
                    <span className="h-[4px] w-[6px] rounded-t-full border-t-[2px] border-r-[1px] border-l-[1px] border-[#67e8f9] drop-shadow-[0_0_4px_rgba(103,232,249,0.95)]" />
                  </>
                ) : (
                  <>
                    {/* Luminous anime/chibi eyes with double white sparkles */}
                    <span className="cutebot-eye relative h-[6.5px] w-[5px] rounded-full bg-gradient-to-b from-[#a5f3fc] to-[#22d3ee] shadow-[0_0_6px_rgba(34,211,238,0.95)]">
                      <span className="absolute top-[1px] left-[1px] h-[2px] w-[2px] rounded-full bg-white" />
                      <span className="absolute right-[0.8px] bottom-[1px] h-[1px] w-[1px] rounded-full bg-white/90" />
                    </span>
                    <span className="cutebot-eye relative h-[6.5px] w-[5px] rounded-full bg-gradient-to-b from-[#a5f3fc] to-[#22d3ee] shadow-[0_0_6px_rgba(34,211,238,0.95)]">
                      <span className="absolute top-[1px] left-[1px] h-[2px] w-[2px] rounded-full bg-white" />
                      <span className="absolute right-[0.8px] bottom-[1px] h-[1px] w-[1px] rounded-full bg-white/90" />
                    </span>
                  </>
                )}
              </div>

              {/* Rosy Blushing Cheeks + Cute Tiny Smile / Voice Pulse */}
              <div
                ref={mouthRef}
                className="mt-[1.5px] flex w-[21px] items-center justify-between"
              >
                <span className="h-[2.5px] w-[4px] rounded-full bg-rose-400/90 shadow-[0_0_4px_rgba(251,113,133,0.75)]" />
                {isOpen ? (
                  <div className="flex items-end gap-[1.2px]">
                    <span className="h-[3px] w-[1.4px] animate-pulse rounded-full bg-[#67e8f9]" />
                    <span className="h-[5px] w-[1.4px] animate-pulse rounded-full bg-[#38bdf8]" />
                    <span className="h-[3px] w-[1.4px] animate-pulse rounded-full bg-[#67e8f9]" />
                  </div>
                ) : (
                  <span className="h-[2.5px] w-[5px] rounded-b-full border-b-[1.4px] border-[#67e8f9]" />
                )}
                <span className="h-[2.5px] w-[4px] rounded-full bg-rose-400/90 shadow-[0_0_4px_rgba(251,113,133,0.75)]" />
              </div>
            </div>
          </div>

          {/* Chubby Marshmallow Mini Torso & Tiny Waving Hands */}
          <div
            className="pointer-events-none absolute top-[38px] left-1/2 flex items-center"
            style={{ transform: 'translateX(-50%) translateZ(9px)' }}
          >
            {/* Tiny Waving Left Hand */}
            <span className="cutebot-arm-left mr-[2px] h-[8px] w-[4.5px] rounded-full border border-white/90 bg-gradient-to-b from-white to-slate-200 shadow-xs" />

            {/* Chubby Rounded Chest Pod with Glowing Heart-Core Dot */}
            <div className="cutebot-head flex h-[12px] w-[19px] items-center justify-center rounded-b-[10px] rounded-t-[6px]">
              <span className="h-[4.5px] w-[4.5px] rounded-full bg-gradient-to-tr from-[#0b8ea6] to-[#67e8f9] shadow-[0_0_6px_rgba(34,211,238,0.95)]" />
            </div>

            {/* Tiny Waving Right Hand */}
            <span className="cutebot-arm-right ml-[2px] h-[8px] w-[4.5px] rounded-full border border-white/90 bg-gradient-to-b from-white to-slate-200 shadow-xs" />
          </div>
        </div>
      </div>
    </>
  );
}
