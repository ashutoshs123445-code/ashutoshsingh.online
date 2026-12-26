import { ExternalLink, Monitor, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ProjectItem } from '../data/portfolioData';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  const [viewMode, setViewMode] = useState<'overview' | 'live'>('live');

  useEffect(() => {
    setViewMode('live');
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-project-title"
      onClick={onClose}
      className="fixed inset-0 z-70 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-md sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel flex max-h-[90vh] w-full max-w-5xl flex-col bg-white/85!"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-900/10 px-6 py-4">
          <div className="min-w-0">
            <div className="font-mono-code text-[11px] text-[#0b8ea6] uppercase">
              {project.eyebrow} · {project.meta}
            </div>
            <h2
              id="modal-project-title"
              className="font-display truncate text-xl font-bold text-[#101522]"
            >
              {project.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setViewMode((prev) => (prev === 'live' ? 'overview' : 'live'))
              }
              className="btn-glass-ghost inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              {viewMode === 'live' ? 'Details' : 'Live View'}
            </button>

            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-glass-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
            >
              Open Live Site
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-900/10 text-[#101522] hover:bg-white/60 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {viewMode === 'live' ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-900/10 bg-white/60 px-4 py-2 font-mono-code text-xs text-[#5f6878]">
                <span className="truncate">{project.liveUrl}</span>
                <span className="font-semibold text-[#0b8ea6] shrink-0">
                  Production Live
                </span>
              </div>

              <div className="h-[62vh] w-full overflow-hidden rounded-2xl border border-slate-900/10 bg-white">
                <iframe
                  title={`${project.title} live site`}
                  src={project.liveUrl}
                  allow="microphone; camera; clipboard-write; autoplay"
                  className="h-full w-full border-0"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
              <div className="overflow-hidden rounded-2xl border border-white/70 bg-slate-900 md:col-span-6">
                <img
                  src={project.image}
                  alt={project.imageAlt}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-72 w-full object-cover object-top md:h-full"
                />
              </div>
              <div className="flex flex-col justify-between md:col-span-6">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#101522]">
                    Production Overview
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                    {project.architectureNotes}
                  </p>
                  <h4 className="mt-5 font-display text-sm font-semibold text-[#101522]">
                    Highlights
                  </h4>
                  <ul className="mt-2 space-y-2 text-sm text-[#475569]">
                    {project.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6f52d9]"
                        />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6">
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-glass-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold"
                  >
                    Visit {project.linkLabel}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
