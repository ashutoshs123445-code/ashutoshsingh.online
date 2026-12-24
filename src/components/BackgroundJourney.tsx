import {
  CERTIFICATIONS,
  CORE_STRENGTHS,
  EDUCATION,
} from '../data/portfolioData';

export function BackgroundJourney() {
  return (
    <>
      <section
        id="education"
        className="relative z-2 mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-24"
      >
        <div className="mb-12 flex items-baseline gap-4">
          <span className="font-mono-code text-[13px] text-[#6f52d9]">04</span>
          <h2
            className="font-display font-semibold tracking-[-0.01em] text-[#101522]"
            style={{ fontSize: 'clamp(26px, 3.4vw, 38px)' }}
          >
            Education
          </h2>
          <div
            className="h-px flex-1"
            style={{
              background:
                'linear-gradient(90deg, rgba(15,23,42,0.12), transparent)',
            }}
          />
        </div>

        <div className="glass-panel p-7 sm:p-10">
          <div className="edu-timeline">
            {EDUCATION.map((edu) => (
              <div key={edu.title} className="edu-item">
                <div className="font-mono-code mb-1.5 text-[12px] text-[#6f52d9]">
                  {edu.date}
                </div>
                <h3 className="font-display mb-1 text-[19px] font-semibold text-[#101522]">
                  {edu.title}
                </h3>
                <div className="text-[14px] text-[#5f6878]">{edu.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="skills"
        className="relative z-2 mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-24"
      >
        <div className="mb-12 flex items-baseline gap-4">
          <span className="font-mono-code text-[13px] text-[#6f52d9]">05</span>
          <h2
            className="font-display font-semibold tracking-[-0.01em] text-[#101522]"
            style={{ fontSize: 'clamp(26px, 3.4vw, 38px)' }}
          >
            Skills &amp; Certifications
          </h2>
          <div
            className="h-px flex-1"
            style={{
              background:
                'linear-gradient(90deg, rgba(15,23,42,0.12), transparent)',
            }}
          />
        </div>

        <div className="grid grid-cols-1 gap-[22px] md:grid-cols-2">
          <div className="glass-panel p-8 sm:p-9">
            <div className="font-mono-code mb-[18px] text-[11.5px] tracking-[0.06em] text-[#0b8ea6] uppercase">
              Core strengths
            </div>
            <div className="flex flex-wrap gap-2.5">
              {CORE_STRENGTHS.map((skill) => (
                <span key={skill} className="glass-tile">
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="glass-panel p-8 sm:p-9">
            <div className="font-mono-code mb-2 text-[11.5px] tracking-[0.06em] text-[#0b8ea6] uppercase">
              Certifications
            </div>
            <ul className="divide-y divide-slate-900/10">
              {CERTIFICATIONS.map((cert) => (
                <li
                  key={cert}
                  className="flex items-center gap-3 py-3 text-[14.5px] text-[#374151] last:pb-0"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#6f52d9]"
                    style={{ boxShadow: '0 0 8px var(--violet)' }}
                  />
                  <span>{cert}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
