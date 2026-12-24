import { useEffect, useState } from 'react';

const NAV_LINKS = [
  { label: 'Home', href: '#top' },
  { label: 'Profile', href: '#profile' },
  { label: 'Experience', href: '#experience' },
  { label: 'Projects', href: '#projects' },
  { label: 'Education', href: '#education' },
  { label: 'Skills', href: '#skills' },
  { label: 'Response', href: '#response' },
  { label: 'Contact', href: '#contact' },
];

export function Navbar() {
  const [activeId, setActiveId] = useState<string>('top');

  useEffect(() => {
    const ids = NAV_LINKS.map((l) => l.href.slice(1));
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-32% 0px -52% 0px', threshold: [0.05, 0.2, 0.5] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <nav aria-label="Primary" className="liquid-nav">
      {NAV_LINKS.map((item) => {
        const isActive = `#${activeId}` === item.href;
        return (
          <a
            key={item.href}
            href={item.href}
            onClick={() => setActiveId(item.href.slice(1))}
            className={isActive ? 'nav-active' : undefined}
            aria-current={isActive ? 'location' : undefined}
          >
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
