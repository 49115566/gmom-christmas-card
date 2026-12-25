import { useEffect, useRef, useState } from 'react';
import { gallery } from '../content';
import { asset } from '../lib/asset';
import Reveal from './Reveal';

interface GalleryProps {
  onOpen: () => void;
}

function PlayIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.5v13l11-6.5-11-6.5Z" />
    </svg>
  );
}

export default function Gallery({ onOpen }: GalleryProps) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (lightbox === null) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [lightbox]);

  const active = lightbox !== null ? gallery[lightbox] : null;

  return (
    <section id="together" className="section section--gallery">
      <div className="container">
        <Reveal className="section-head section-head--center">
          <p className="eyebrow eyebrow--dark">Christmas, together</p>
          <h2 className="section-title section-title--dark">
            Two moments <span className="script-berry">we'll keep forever</span>
          </h2>
          <p className="section-sub section-sub--dark">
            One from Christmas Eve, one from Christmas morning. Both of them are why your card came to life.
          </p>
        </Reveal>

        <div className="gallery-grid">
          {gallery.map((item, index) => (
            <Reveal key={item.id} className="snapshot-wrap" delay={index * 130}>
              <figure className={`snapshot snapshot--${item.id}`}>
                <button
                  type="button"
                  className="snapshot__btn"
                  onClick={() => setLightbox(index)}
                  aria-label={`View a larger version of ${item.title}`}
                >
                  <picture>
                    <source type="image/webp" srcSet={asset(item.webp)} />
                    <img
                      src={asset(item.jpg)}
                      alt={item.alt}
                      width={2560}
                      height={item.id === 'eve' ? 2051 : 1920}
                      loading="lazy"
                      decoding="async"
                    />
                  </picture>
                  <span className="snapshot__zoom" aria-hidden="true">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" />
                    </svg>
                  </span>
                </button>
                <figcaption className="snapshot__caption">
                  <span className="snapshot__label">{item.label}</span>
                  <h3 className="snapshot__title script-berry">{item.title}</h3>
                  <p>{item.caption}</p>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>

        <Reveal className="gallery-story" delay={140}>
          <span className="gallery-story__star" aria-hidden="true">✦</span>
          <p>
            Your card began with these two photos: a story on Christmas Eve, and gifts on Christmas morning.
            Everything in between—the twinkling lights, the snow at the window, Newt's wagging tail—was made to bring
            those two moments to life for you.
          </p>
          <button type="button" className="btn btn--ink" onClick={onOpen}>
            <PlayIcon />
            <span>Watch your card again</span>
          </button>
        </Reveal>
      </div>

      {active && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${active.title} — larger photo`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setLightbox(null);
          }}
        >
          <figure className="lightbox__figure">
            <button
              ref={closeRef}
              type="button"
              className="icon-btn lightbox__close"
              onClick={() => setLightbox(null)}
              aria-label="Close larger photo"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
            <picture>
              <source type="image/webp" srcSet={asset(active.webp)} />
              <img src={asset(active.jpg)} alt={active.alt} />
            </picture>
            <figcaption>
              <span className="snapshot__label">{active.label}</span>
              <p>{active.caption}</p>
            </figcaption>
          </figure>
        </div>
      )}
    </section>
  );
}
