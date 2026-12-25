import { letter } from '../content';
import Reveal from './Reveal';

interface LetterSectionProps {
  onOpen: () => void;
}

function PrintIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 8V4h10v4" />
      <rect x="4" y="8" width="16" height="9" rx="2" />
      <path d="M7 14h10v6H7z" />
    </svg>
  );
}

export default function LetterSection({ onOpen }: LetterSectionProps) {
  return (
    <section id="letter" className="section section--letter">
      <div className="container container--narrow">
        <Reveal className="section-head section-head--center">
          <p className="eyebrow eyebrow--dark">A letter for you</p>
          <h2 className="section-title section-title--dark">Some things we wanted you to know</h2>
        </Reveal>

        <Reveal className="letter-paper" delay={120}>
          <div className="letter-paper__ornament" aria-hidden="true">
            <span />
            <b>✦</b>
            <span />
          </div>
          <p className="script letter-paper__dear">Dear G'mom,</p>
          {letter.paragraphs.map((paragraph, index) => (
            <p key={paragraph} className={`letter-paper__p ${index === 0 ? 'letter-paper__p--first' : ''}`}>
              {paragraph}
            </p>
          ))}
          <p className="letter-paper__p letter-paper__closing">{letter.closing}</p>

          <div className="letter-paper__sign">
            <p>{letter.signoff}</p>
            <p className="script letter-paper__names">{letter.signature}</p>
            <p className="letter-paper__ps">{letter.ps}</p>
          </div>

          <div className="wax-seal letter-paper__seal" aria-hidden="true">
            <span>G</span>
          </div>

          <div className="letter-paper__actions no-print">
            <button type="button" className="btn btn--ink" onClick={() => window.print()}>
              <PrintIcon />
              <span>Print this letter</span>
            </button>
            <button type="button" className="btn btn--ink-ghost" onClick={onOpen}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5.5v13l11-6.5-11-6.5Z" />
              </svg>
              <span>Watch the card</span>
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
