import { Linkedin } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';

export function ContactFooter() {
  return (
    <>
      <section
        id="contact"
        className="relative z-2 mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-24"
      >
        <div className="glass-panel p-10 text-center sm:p-14">
          <h2
            className="font-display mb-4 font-bold text-[#101522]"
            style={{ fontSize: 'clamp(30px, 4vw, 46px)' }}
          >
            Let&apos;s build something.
          </h2>
          <p className="mx-auto mb-8 max-w-[440px] text-[15.5px] leading-relaxed text-[#5f6878]">
            Open to internships, collaborations, and anything that lets me learn
            by doing. Reach out — I reply fast.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <a
              className="glass-icon-btn"
              href={`mailto:${PROFILE.email}`}
              aria-label="Email Ashutosh"
              title="Email"
            >
              <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-none stroke-current stroke-[1.9]" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 5.5h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="m4 7 8 6 8-6" />
              </svg>
            </a>

            <a
              className="glass-icon-btn"
              href={PROFILE.phoneHref}
              aria-label="Call Ashutosh"
              title="Call"
            >
              <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-none stroke-current stroke-[1.9]" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7.2 3.5h3l1.5 4-2.1 1.7a14.8 14.8 0 0 0 5.2 5.2l1.7-2.1 4 1.5v3c0 1-.8 1.8-1.8 1.8C11.2 18.6 5.4 12.8 5.4 5.3c0-1 .8-1.8 1.8-1.8Z" />
              </svg>
            </a>

            <a
              className="glass-icon-btn"
              href={PROFILE.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn — Ashutosh Singh"
              title="LinkedIn"
            >
              <Linkedin className="h-[22px] w-[22px]" aria-hidden="true" />
            </a>

            <a
              className="glass-icon-btn"
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub — ashutoshs123445-code"
              title="GitHub"
            >
              <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-current" aria-hidden="true">
                <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.36-1.18-3.36-1.18-.46-1.15-1.11-1.46-1.11-1.46-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02A9.6 9.6 0 0 1 12 6.84c.85 0 1.71.11 2.51.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
              </svg>
            </a>

            <a
              className="glass-icon-btn"
              href={PROFILE.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram — ashu_singh9336"
              title="Instagram"
            >
              <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-none stroke-current stroke-[1.9]" aria-hidden="true">
                <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.4" cy="6.7" r="1" fill="currentColor" stroke="none" />
              </svg>
            </a>

            <a
              className="glass-icon-btn"
              href={PROFILE.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp Ashutosh"
              title="WhatsApp"
            >
              <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-none stroke-current stroke-[1.9]" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.2 11.5a8.2 8.2 0 0 1-12.1 7.1L3.8 20l1.5-4.1A8.2 8.2 0 1 1 20.2 11.5Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.1 8.1c.2-.4.5-.4.8-.4h.6c.2 0 .4.1.5.4l.6 1.4c.1.2.1.4-.1.6l-.6.7c.6 1 1.4 1.8 2.4 2.4l.7-.6c.2-.2.4-.2.6-.1l1.4.6c.3.1.4.3.4.5v.6c0 .3 0 .6-.4.8-.4.2-1.1.3-1.6.1-1.4-.4-2.8-1.3-4-2.4-1.2-1.2-2-2.6-2.4-4-.2-.5-.1-1.2.1-1.6Z" />
              </svg>
            </a>
          </div>
        </div>
      </section>

      <footer className="font-mono-code relative z-2 px-5 pt-6 pb-16 text-center text-[12.5px] text-[#94A0B4]">
        {PROFILE.footerText}
      </footer>
    </>
  );
}
