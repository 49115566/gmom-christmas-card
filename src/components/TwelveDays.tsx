import { useRef, useState } from 'react';
import { ornaments } from '../content';
import { usePrefersReducedMotion } from '../lib/usePrefersReducedMotion';
import OrnamentIcon, { type OrnamentColor, type OrnamentPattern } from './OrnamentIcon';
import Reveal from './Reveal';

export default function TwelveDays() {
  const [opened, setOpened] = useState<Set<number>>(() => new Set());
  const [selected, setSelected] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const ensurePanelVisible = () => {
    const panel = panelRef.current;
    if (!panel) return;
    window.requestAnimationFrame(() => {
      const rect = panel.getBoundingClientRect();
      const outOfView = rect.top > window.innerHeight - 140 || rect.bottom < 120;
      if (outOfView) {
        panel.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
      }
    });
  };

  const openOrnament = (index: number) => {
    setShowAll(false);
    setSelected(index);
    setOpened((prev) => {
      if (prev.has(index)) return prev;
      const next = new Set(prev);
      next.add(index);
      return next;
    });
    ensurePanelVisible();
  };

  const openAll = () => {
    setOpened(new Set(ornaments.map((_, i) => i)));
    setSelected(null);
    setShowAll(true);
    ensurePanelVisible();
  };

  const reset = () => {
    setOpened(new Set());
    setSelected(null);
    setShowAll(false);
  };

  const active = selected !== null ? ornaments[selected] : null;

  return (
    <section id="twelve" className="section section--twelve">
      <div className="twelve__glow" aria-hidden="true" />
      <div className="container">
        <Reveal className="section-head section-head--center section-head--light">
          <p className="eyebrow">A little Christmas countdown</p>
          <h2 className="section-title">
            Twelve Days <span className="script-gold">of G'mom</span>
          </h2>
          <p className="section-sub">
            Twelve ornaments, twelve reasons. Open one whenever you like—there is no hurry here.
          </p>
        </Reveal>

        <div className="twelve__toolbar">
          <p className="twelve__progress" aria-live="polite">
            <span className="twelve__progress-num">{opened.size}</span> of {ornaments.length} ornaments opened
          </p>
          <div className="twelve__actions">
            <button type="button" className="btn btn--gold btn--small" onClick={openAll}>
              Open all 12
            </button>
            <button
              type="button"
              className="btn btn--ghost-light btn--small"
              onClick={reset}
              disabled={opened.size === 0 && !showAll}
            >
              Put them back
            </button>
          </div>
        </div>

        <div className="twelve__layout">
          <Reveal className="twelve__hanger" delay={80}>
            <svg className="twelve__swag" viewBox="0 0 600 62" preserveAspectRatio="none" aria-hidden="true">
              <path d="M-10 10 Q 150 60 300 26 T 610 10" fill="none" stroke="#143a2c" strokeWidth="20" strokeLinecap="round" />
              <path d="M-10 10 Q 150 60 300 26 T 610 10" fill="none" stroke="#26614b" strokeWidth="10" strokeLinecap="round" strokeDasharray="2 12" />
              <path d="M-10 10 Q 150 60 300 26 T 610 10" fill="none" stroke="#8fb69c" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
              {[40, 110, 170, 230, 300, 370, 430, 490, 560].map((cx, i) => (
                <g key={cx}>
                  <circle cx={cx} cy={i % 2 === 0 ? 33 : 37} r={i % 3 === 0 ? 4.2 : 3} fill="#e3b65c" />
                  <circle cx={cx - 5} cy={i % 2 === 0 ? 39 : 44} r="1.7" fill="#c24757" />
                </g>
              ))}
            </svg>

            <div className="twelve__garland" role="group" aria-label="Twelve ornaments to open">
              {ornaments.map((item, index) => {
                const isOpened = opened.has(index);
                const isSelected = selected === index && !showAll;
                return (
                  <button
                    key={item.title}
                    type="button"
                    className={`bauble-btn ${isOpened ? 'is-opened' : ''} ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => openOrnament(index)}
                    aria-pressed={isOpened}
                    aria-label={`Ornament ${index + 1}${isOpened ? ', opened' : ''}`}
                  >
                    <span className="bauble-btn__string" aria-hidden="true" />
                    <OrnamentIcon
                      color={item.color as OrnamentColor}
                      pattern={item.pattern as OrnamentPattern}
                      className="bauble-btn__icon"
                    />
                    <span className="bauble-btn__num" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="twelve__hint">
              <span aria-hidden="true">✦</span> Tap an ornament to open it
            </p>
          </Reveal>

          <Reveal className="twelve__panel-wrap" delay={160}>
            <div ref={panelRef} className="twelve__panel" aria-live="polite">
              {showAll ? (
                <div className="twelve__summary">
                  <p className="eyebrow eyebrow--dark">All twelve opened</p>
                  <h3 className="script twelve__panel-title">Twelve reasons we're glad for you</h3>
                  <ol className="twelve__list">
                    {ornaments.map((item, index) => (
                      <li key={item.title}>
                        <span className="twelve__list-num">{String(index + 1).padStart(2, '0')}</span>
                        <div>
                          <strong>{item.title}</strong>
                          <p>{item.text}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <p className="twelve__summary-foot">With love, from all of us—and Newt.</p>
                </div>
              ) : active ? (
                <div className="twelve__message" key={selected}>
                  <p className="eyebrow eyebrow--dark">Ornament {String((selected ?? 0) + 1).padStart(2, '0')} of 12</p>
                  <h3 className="script twelve__panel-title">{active.title}</h3>
                  <p className="twelve__panel-text">{active.text}</p>
                  <div className="twelve__panel-mark" aria-hidden="true">
                    <OrnamentIcon
                      color={active.color as OrnamentColor}
                      pattern={active.pattern as OrnamentPattern}
                    />
                  </div>
                  <p className="twelve__panel-foot">
                    {opened.size === ornaments.length
                      ? 'That is all twelve. We hope a few of them made you smile.'
                      : opened.size > 1
                        ? `${opened.size} opened so far. Keep going whenever you like.`
                        : 'One opened. Eleven more whenever you are ready.'}
                  </p>
                </div>
              ) : (
                <div className="twelve__placeholder">
                  <div className="twelve__placeholder-icon" aria-hidden="true">
                    <OrnamentIcon color="gold" pattern="stars" />
                  </div>
                  <h3 className="script twelve__panel-title">Pick an ornament</h3>
                  <p className="twelve__panel-text">
                    Each bauble holds a little reason we are thankful for you. Tap any one on the garland and it will
                    open right here.
                  </p>
                  <p className="twelve__panel-foot">No order, no hurry. Open them one at a time, or all at once.</p>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
