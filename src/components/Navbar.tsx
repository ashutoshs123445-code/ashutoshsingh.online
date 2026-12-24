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
  return (
    <nav aria-label="Primary" className="liquid-nav">
      {NAV_LINKS.map((item) => (
        <a key={item.href} href={item.href}>
          {item.label}
        </a>
      ))}
    </nav>
  );
}
