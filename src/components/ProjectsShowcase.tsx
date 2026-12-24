import { useEffect, useRef, useState } from 'react';
import {
  PROJECTS,
  type ProjectCategory,
  type ProjectItem,
} from '../data/portfolioData';

interface ProjectsShowcaseProps {
  onSelectProject: (project: ProjectItem) => void;
}

const FILTERS: { id: ProjectCategory; label: string }[] = [
  { id: 'all', label: 'All Production' },
  { id: 'ai-vision', label: 'AI & Vision' },
  { id: 'web-campus', label: 'Web & Campus' },
];

function LiveSiteThumbnail({
  project,
  onClick,
}: {
  project: ProjectItem;
  onClick: () => void;
}) {
  const boxRef = useRef<HTMLButtonElement | null>(null);
  const [scale, setScale] = useState(0.36);
  const [iframeReady, setIframeReady] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / 1280);
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <button
      ref={boxRef}
      type="button"
      onClick={onClick}
      aria-label={`Open live preview for ${project.title}`}
      className="relative mb-5 block aspect-[16/9] w-full overflow-hidden rounded-[14px] border border-white/70 bg-slate-900 text-left cursor-pointer"
    >
      {/* Fallback layer while live site loads */}
      {!fallbackFailed ? (
        <img
          src={project.image}
          alt={project.imageAlt}
          referrerPolicy="no-referrer"
          onError={() => setFallbackFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            iframeReady ? 'opacity-0' : 'opacity-100'
          }`}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900 text-xs font-semibold text-slate-300">
          {project.title}
        </div>
      )}

      {/* Live Website Viewport Capture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-[720px] w-[1280px] origin-top-left"
        style={{ transform: `scale(${scale})` }}
      >
        <iframe
          title={`${project.title} live website thumbnail`}
          src={project.liveUrl}
          loading="lazy"
          sandbox="allow-scripts allow-same-origin allow-forms"
          tabIndex={-1}
          onLoad={() => setIframeReady(true)}
          className="h-[720px] w-[1280px] border-0 bg-white"
        />
      </div>

      {/* Subtle hover overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent opacity-60 transition-opacity hover:opacity-20" />
    </button>
  );
}

export function ProjectsShowcase({ onSelectProject }: ProjectsShowcaseProps) {
  const [filter, setFilter] = useState<ProjectCategory>('all');

  const visibleProjects =
    filter === 'all'
      ? PROJECTS
      : PROJECTS.filter((project) => project.category === filter);

  return (
    <section
      id="projects"
      className="relative z-2 mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mb-10 flex flex-wrap items-baseline gap-4">
        <span className="font-mono-code text-[13px] text-[#6f52d9]">03</span>
        <h2
          className="font-display font-semibold tracking-[-0.01em] text-[#101522]"
          style={{ fontSize: 'clamp(26px, 3.4vw, 38px)' }}
        >
          Projects
        </h2>
        <div
          className="h-px flex-1"
          style={{
            background:
              'linear-gradient(90deg, rgba(15,23,42,0.12), transparent)',
          }}
        />
        <div
          role="group"
          aria-label="Filter projects"
          className="flex flex-wrap items-center gap-1.5"
        >
          {FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'btn-glass-primary text-[#101522]'
                    : 'text-[#5f6878] hover:text-[#101522]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-[22px] md:grid-cols-2">
        {visibleProjects.map((project) => (
          <article
            key={project.id}
            className="glass-panel glass-card-hover flex flex-col justify-between p-7 sm:p-8"
          >
            <div>
              <LiveSiteThumbnail
                project={project}
                onClick={() => onSelectProject(project)}
              />

              <div className="font-mono-code mb-3 text-[11.5px] tracking-[0.06em] text-[#0b8ea6] uppercase">
                {project.eyebrow}
              </div>
              <h3 className="font-display mb-1.5 text-[21px] font-semibold text-[#101522]">
                {project.title}
              </h3>
              <div className="font-mono-code mb-4 text-[13px] text-[#5f6878]">
                {project.meta}
              </div>
              <p className="text-[14.5px] leading-[1.7] text-[#475569]">
                {project.summary}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-5 pt-2">
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border-b border-transparent text-[13.5px] font-semibold text-[#0b8ea6] transition-colors hover:border-[#0b8ea6]"
              >
                {project.linkLabel} ↗
              </a>

              <button
                type="button"
                onClick={() => onSelectProject(project)}
                className="inline-flex items-center gap-1.5 border-b border-transparent text-[13.5px] font-semibold text-[#6f52d9] transition-colors hover:border-[#6f52d9] cursor-pointer"
              >
                Live Preview
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
