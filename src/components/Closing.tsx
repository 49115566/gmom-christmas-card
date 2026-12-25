import Reveal from './Reveal';
import Snowfall from './Snowfall';

interface ClosingProps {
  onOpen: () => void;
}

export default function Closing({ onOpen }: ClosingProps) {
  return (
    <section id="closing" className="closing">
      <Snowfall className="closing__snow" density={60} seed={909} maxSize={2.4} opacity={0.55} />
      <div className="closing__glow" aria-hidden="true" />
      <div className="container container--narrow closing__inner">
        <Reveal>
          <div className="closing__stars" aria-hidden="true">
            <span>✦</span>
            <b>✦</b>
            <span>✦</span>
          </div>
          <p className="eyebrow">With all our love</p>
          <h2 className="closing__title">
            <span className="closing__lead">We love you,</span>
            <span className="closing__name script-gold">G'mom</span>
          </h2>
          <p className="closing__blessing">
            May your Christmas be full of warm lights, happy noise, good food, and all your favorite people. Thank you
            for everything you do for our family—not just at Christmas, but all through the year.
          </p>
          <p className="closing__names">
            Joy <i>·</i> Walter <i>·</i> James <i>·</i> Craig <i>·</i> Bryce
            <span className="closing__newt">and <span className="closing__newt-name">Newt</span></span>
          </p>
          <div className="closing__actions">
            <button type="button" className="btn btn--gold btn--large" onClick={onOpen}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5.5v13l11-6.5-11-6.5Z" />
              </svg>
              <span>Watch your card again</span>
            </button>
            <a className="btn btn--ghost" href="#top">
              Back to the top
            </a>
          </div>
        </Reveal>
      </div>
      <footer className="site-footer">
        <p>
          Made with love for G'mom <span aria-hidden="true">·</span> Christmas 2026{' '}
          <span aria-hidden="true">·</span> The Truitts
        </p>
      </footer>
    </section>
  );
}
