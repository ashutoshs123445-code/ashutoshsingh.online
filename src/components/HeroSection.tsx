import { useEffect, useRef, useState } from 'react';
import { PROFILE } from '../data/portfolioData';

interface HeroSectionProps {
  onOpenJarvis: () => void;
}

export function HeroSection({ onOpenJarvis }: HeroSectionProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (reduced || !finePointer) return;

    const handleMove = (e: MouseEvent) => {
      const rect = card.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / rect.width;
      const dy = (e.clientY - cy) / rect.height;
      card.style.transform = `perspective(900px) rotateY(${dx * 6}deg) rotateX(${-dy * 6}deg)`;
    };

    const handleLeave = () => {
      card.style.transform = 'perspective(900px) rotateY(0deg) rotateX(0deg)';
    };

    document.addEventListener('mousemove', handleMove);
    card.addEventListener('mouseleave', handleLeave);
    return () => {
      document.removeEventListener('mousemove', handleMove);
      card.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  return (
    <header
      id="top"
      className="relative z-2 mx-auto flex min-h-screen max-w-[1100px] items-center px-5 pt-28 pb-16 sm:px-8"
    >
      <div className="grid w-full grid-cols-1 items-center gap-10 md:grid-cols-[1.3fr_0.9fr] md:gap-14">
        <div>
          <h1
            className="font-display font-bold tracking-[-0.02em]"
            style={{
              fontSize: 'clamp(42px, 6.2vw, 84px)',
              lineHeight: 0.98,
              background: 'linear-gradient(180deg, #12151C 0%, #3A4150 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {PROFILE.firstName}
            <br />
            {PROFILE.lastName}
          </h1>

          <div
            className="mt-3.5 font-display font-medium"
            style={{
              fontSize: 'clamp(18px, 2.4vw, 26px)',
              background: 'linear-gradient(90deg, var(--cyan), var(--violet))',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            {PROFILE.role}
          </div>

          <p className="mt-6 max-w-[520px] text-[16px] leading-[1.7] text-[#5f6878]">
            {PROFILE.lede}
          </p>

          <div className="mt-8 flex flex-wrap gap-3.5">
            <a
              href="#contact"
              className="btn-glass-primary inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              Get in touch
            </a>
            <a
              href="#projects"
              className="btn-glass-ghost inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              View projects
            </a>
            <button
              type="button"
              onClick={onOpenJarvis}
              className="btn-glass-ghost inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ask J.A.R.V.I.S.
            </button>
          </div>
        </div>

        <div
          ref={cardRef}
          className="photo-card mx-auto w-full max-w-[340px] md:max-w-none transition-transform duration-150 ease-out"
        >
          <div className="photo-card-inner">
            {!imgFailed ? (
              <img
                src={PROFILE.portraitUrl}
                alt="Portrait of Ashutosh Singh"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover object-top"
                style={{ filter: 'saturate(1.08) contrast(1.05)' }}
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 text-slate-900">
                <span className="font-display text-4xl font-bold">AS</span>
                <span className="mt-1 text-xs text-slate-600">{PROFILE.fullName}</span>
              </div>
            )}
            <div className="font-mono-code absolute right-[18px] bottom-[18px] left-[18px] z-3 flex items-end justify-between text-[11px] text-white">
              <span>
                ASHUTOSH SINGH
                <br />
                AI STUDENT
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
