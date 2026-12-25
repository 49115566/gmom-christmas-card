import { useEffect, useState } from 'react';
import { hasFamilyNotes } from '../content';

interface HeaderProps {
  onOpen: () => void;
}

const LINKS = [
  { href: '#letter', label: 'A Letter' },
  ...(hasFamilyNotes ? [{ href: '#notes', label: 'From All of Us' }] : []),
  { href: '#twelve', label: 'Twelve Days' },
  { href: '#together', label: 'Our Photos' },
];

export default function Header({ onOpen }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="site-header__inner">
        <a className="site-header__brand" href="#top" aria-label="For G'mom — back to the top">
          <span className="script-gold">For G'mom</span>
        </a>
        <nav className="site-nav" aria-label="Sections">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
        <button type="button" className="btn btn--gold btn--small site-header__cta" onClick={onOpen}>
          Open card
        </button>
      </div>
    </header>
  );
}
