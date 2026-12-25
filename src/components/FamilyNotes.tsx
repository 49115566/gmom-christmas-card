import { familyNotes, hasFamilyNotes } from '../content';
import OrnamentIcon, { type OrnamentColor, type OrnamentPattern } from './OrnamentIcon';
import Reveal from './Reveal';
import Snowfall from './Snowfall';

const PATTERNS: OrnamentPattern[] = ['stars', 'snow', 'swirl', 'stripes', 'dots'];

/**
 * Rendered only when at least one env note is non-blank. Each card comes from
 * VITE_NOTE_<NAME>; blank notes simply disappear and the row stays centered.
 */
export default function FamilyNotes() {
  if (!hasFamilyNotes) return null;

  return (
    <section id="notes" className="section section--notes">
      <Snowfall className="section__snow" density={34} seed={414} maxSize={2.2} opacity={0.32} />
      <div className="container">
        <Reveal className="section-head section-head--center section-head--light">
          <p className="eyebrow">From all of us</p>
          <h2 className="section-title">
            A few words, <span className="script-gold">straight from the heart</span>
          </h2>
          <p className="section-sub">
            {familyNotes.length === 1
              ? 'One note to start—and so much more where that came from.'
              : `${familyNotes.length} notes, each one written just for you.`}
          </p>
        </Reveal>

        <ul className="notes-grid" data-count={familyNotes.length}>
          {familyNotes.map((note, index) => (
            <Reveal as="li" key={note.id} className="family-note-wrap" delay={index * 90}>
              <article className={`family-note family-note--${note.accent}`}>
                <div className="family-note__ornament">
                  <OrnamentIcon
                    color={note.accent as OrnamentColor}
                    pattern={PATTERNS[index % PATTERNS.length]}
                  />
                </div>
                <p className="family-note__from">A note from {note.name}</p>
                <p className="family-note__text">{note.text}</p>
                <footer className="family-note__sign">
                  <span className="family-note__line" aria-hidden="true" />
                  <span className="script family-note__name">{note.name}</span>
                </footer>
              </article>
            </Reveal>
          ))}
        </ul>

        <Reveal className="notes-foot" delay={140}>
          <span aria-hidden="true">✦</span>
          <p>And there's plenty more where those came from.</p>
          <span aria-hidden="true">✦</span>
        </Reveal>
      </div>
    </section>
  );
}
