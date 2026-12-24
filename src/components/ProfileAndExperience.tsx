import { EXPERIENCE } from '../data/portfolioData';

export function ProfileAndExperience() {
  return (
    <>
      <section
        id="profile"
        className="relative z-2 mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-24"
      >
        <div className="mb-12 flex items-baseline gap-4">
          <span className="font-mono-code text-[13px] text-[#6f52d9]">01</span>
          <h2
            className="font-display font-semibold tracking-[-0.01em] text-[#101522]"
            style={{ fontSize: 'clamp(26px, 3.4vw, 38px)' }}
          >
            Profile
          </h2>
          <div
            className="h-px flex-1"
            style={{
              background:
                'linear-gradient(90deg, rgba(15,23,42,0.12), transparent)',
            }}
          />
        </div>

        <div className="glass-panel p-7 text-[16.5px] leading-[1.85] text-[#374151] sm:p-10 sm:text-[17px]">
          Motivated B.Tech student majoring in{' '}
          <strong className="font-semibold text-[#0b8ea6]">
            Artificial Intelligence
          </strong>
          , with a strong academic foundation in science and mathematics.
          Practical experience includes designing and launching a{' '}
          <strong className="font-semibold text-[#0b8ea6]">
            live school website
          </strong>
          , as well as developing communication and time-management skills as an
          independent tutor. Recognized for strong problem-solving and
          multitasking abilities — eager to leverage technical aptitude and
          comfort with AI tools to contribute to innovative tech projects.
        </div>
      </section>

      <section
        id="experience"
        className="relative z-2 mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-24"
      >
        <div className="mb-12 flex items-baseline gap-4">
          <span className="font-mono-code text-[13px] text-[#6f52d9]">02</span>
          <h2
            className="font-display font-semibold tracking-[-0.01em] text-[#101522]"
            style={{ fontSize: 'clamp(26px, 3.4vw, 38px)' }}
          >
            Experience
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
          {EXPERIENCE.map((item) => (
            <article
              key={item.title}
              className="glass-panel glass-card-hover p-8"
            >
              <div className="font-mono-code mb-3 text-[11.5px] tracking-[0.06em] text-[#0b8ea6] uppercase">
                {item.eyebrow}
              </div>
              <h3 className="font-display mb-1.5 text-[21px] font-semibold text-[#101522]">
                {item.title}
              </h3>
              <div className="font-mono-code mb-4 text-[13px] text-[#5f6878]">
                {item.meta}
              </div>
              <p className="text-[14.5px] leading-[1.7] text-[#475569]">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
