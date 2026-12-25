import { useCallback, useEffect, useRef, useState } from 'react';
import CardOverlay from './card/CardOverlay';
import { preloadCardAssets } from './card/assets';
import { primeCardAudio, stopCardAudio } from './card/audio';
import Closing from './components/Closing';
import FamilyNotes from './components/FamilyNotes';
import Gallery from './components/Gallery';
import Header from './components/Header';
import Hero from './components/Hero';
import LetterSection from './components/LetterSection';
import TwelveDays from './components/TwelveDays';
import { usePrefersReducedMotion } from './lib/usePrefersReducedMotion';

export default function App() {
  const [cardOpen, setCardOpen] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const heroButtonRef = useRef<HTMLButtonElement | null>(null);

  // Warm the card's images, fonts and sound in the background after first paint.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void preloadCardAssets();
    }, 900);
    return () => window.clearTimeout(timer);
  }, []);

  const openCard = useCallback(() => {
    primeCardAudio();
    setCardOpen(true);
  }, []);

  const closeCard = useCallback(() => {
    stopCardAudio(true);
    setCardOpen(false);
    window.requestAnimationFrame(() => {
      heroButtonRef.current?.focus({ preventScroll: true });
    });
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to the celebration
      </a>
      <Header onOpen={openCard} />
      <main id="main">
        <Hero onOpen={openCard} primaryButtonRef={heroButtonRef} />
        <LetterSection onOpen={openCard} />
        <FamilyNotes />
        <TwelveDays />
        <Gallery onOpen={openCard} />
        <Closing onOpen={openCard} />
      </main>
      {cardOpen && <CardOverlay onClose={closeCard} reducedMotion={reducedMotion} />}
    </>
  );
}
