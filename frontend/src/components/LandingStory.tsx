import React, { useState, useEffect, useRef } from 'react';
import {
  IconArrowRight,
  IconCalendar,
  IconMapPin,
  IconUsers,
  IconWallet,
  IconCheckCircle,
  IconCheck,
  IconSparkles,
  IconNavigation,
  IconPhone,
  IconUtensils,
  IconPalette,
} from './Icons';

interface LandingStoryProps {
  onStartPlanning: (initialPrompt?: string) => void;
}

interface StoryChapter {
  id: string;
  stepNumber: string;
  tag: string;
  title: string;
  lead: string;
  body: string;
  keyTakeaway: string;
  moodImage: string;
  moodCaption: string;
}

const CHAPTERS: StoryChapter[] = [
  {
    id: 'scene-intent',
    stepNumber: '01',
    tag: 'The Intention',
    title: 'Begin in plain language, not fifteen browser tabs.',
    lead: 'Good outings start with an impulse—who you want to see, how much time you have, and what the day should feel like.',
    body: 'Ask for dinner with four friends under R800, a slow coastal afternoon, or a sheltered cultural morning. Dayform treats your own phrasing as the brief.',
    keyTakeaway: 'No rigid filter trees—describe the day naturally.',
    moodImage: '/images/editorial/inspire-slow-coffee.webp',
    moodCaption: 'Step 01 · Plain-spoken intention',
  },
  {
    id: 'scene-understand',
    stepNumber: '02',
    tag: 'Understanding',
    title: 'Quietly structured into time, neighbourhood, and spend.',
    lead: 'Dayform extracts the real boundaries hidden inside an everyday sentence.',
    body: 'Time windows, Cape Town neighbourhoods, group size, setting preferences, and Rand ceilings are resolved into a transparent brief before any venue is scored.',
    keyTakeaway: 'Clear constraints established before recommendations begin.',
    moodImage: '/images/editorial/cape-town-neighborhood-stroll.webp',
    moodCaption: 'Step 02 · Neighbourhood & budget geometry',
  },
  {
    id: 'scene-evaluate',
    stepNumber: '03',
    tag: 'Selection',
    title: 'Checked against real opening hours and trade-offs.',
    lead: 'A list of pretty places is not a plan unless they work together on the day.',
    body: 'Dayform filters out venues closed during your window, weighs geographic proximity, and keeps cumulative spend honest against your budget ceiling.',
    keyTakeaway: 'Opening hours and cumulative costs verified together.',
    moodImage: '/images/editorial/inspire-food-exploring.webp',
    moodCaption: 'Step 03 · Verified hours & spend',
  },
  {
    id: 'scene-plan',
    stepNumber: '04',
    tag: 'The Itinerary',
    title: 'Sequenced like an editorial travel guide.',
    lead: 'Stops arrive in a realistic rhythm with transit corridors already accounted for.',
    body: 'Each stop receives an arrival window, comfortable duration, travel leg to the next venue, and a plain explanation of why it earned its place.',
    keyTakeaway: 'Chronological pacing with walkable or ride-hail transitions.',
    moodImage: '/images/editorial/inspire-coastal-afternoon.webp',
    moodCaption: 'Step 04 · Paced chronological sequence',
  },
  {
    id: 'scene-adapt',
    stepNumber: '05',
    tag: 'Adaptation',
    title: 'When plans shift, rework only what needs to move.',
    lead: 'Real afternoons rarely run on a stopwatch.',
    body: 'Running forty-five minutes late, rain rolling over the mountain, or hoping to trim the spend? Tell Dayform in a sentence and compare the minimal before-and-after diff.',
    keyTakeaway: 'Non-destructive adaptation with clear comparisons.',
    moodImage: '/images/editorial/inspire-creative-date.webp',
    moodCaption: 'Step 05 · Minimal conversational diff',
  },
  {
    id: 'scene-execute',
    stepNumber: '06',
    tag: 'Going Out',
    title: 'Step out the door with directions and live checks.',
    lead: 'Once saved, your itinerary becomes a calm companion on the ground.',
    body: 'Open one-tap Google Maps directions, check live schedule health, mark stops complete as you go, or return to your Saved Plans library whenever you like.',
    keyTakeaway: 'Built for the street, not just the screen.',
    moodImage: '/images/editorial/cape-town-evening-courtyard.webp',
    moodCaption: 'Step 06 · Ready for the real world',
  },
];

export const LandingStory: React.FC<LandingStoryProps> = ({ onStartPlanning }) => {
  const [activeStep, setActiveStep] = useState(0);
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const handleScrollObserver = () => {
      if (window.innerWidth <= 960) return;
      const viewportHeight = window.innerHeight;
      const triggerPoint = viewportHeight * 0.45;

      let currentActive = 0;
      let minDistance = Infinity;

      chapterRefs.current.forEach((el, index) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const elCenter = rect.top + rect.height / 2;
        const dist = Math.abs(elCenter - triggerPoint);
        if (rect.top <= triggerPoint && rect.bottom >= triggerPoint) {
          currentActive = index;
          minDistance = -1;
        } else if (minDistance !== -1 && dist < minDistance) {
          minDistance = dist;
          currentActive = index;
        }
      });

      setActiveStep(currentActive);
    };

    window.addEventListener('scroll', handleScrollObserver, { passive: true });
    handleScrollObserver();

    return () => window.removeEventListener('scroll', handleScrollObserver);
  }, []);

  const selectChapter = (index: number, shouldScroll = true) => {
    setActiveStep(index);
    if (!shouldScroll || window.innerWidth <= 960) return;
    const target = chapterRefs.current[index];
    if (target) {
      const navOffset = 96;
      const elementPosition = target.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: elementPosition - navOffset,
        behavior: 'smooth',
      });
    }
  };

  const currentChapter = CHAPTERS[activeStep];

  return (
    <section id="how-it-works" className="story-section df-ritual-section">
      <div className="df-section-shell">
        {/* Editorial Intro */}
        <div className="df-ritual-intro">
          <span className="df-section-eyebrow">The Planning Ritual · Six Movements</span>
          <h2 className="df-section-heading">
            From an unhurried thought <em>to a day that holds together.</em>
          </h2>
          <p className="df-ritual-lead">
            Most outing tools hand you twenty pins on a map and leave the arithmetic of opening hours, travel buffers,
            and group budgets to you. Dayform composes the whole sequence.
          </p>
        </div>

        {/* Chapter Index Tabs (Accessible on both desktop and mobile without sticky overlap) */}
        <div className="df-ritual-tabs" role="tablist" aria-label="Planning ritual chapters">
          {CHAPTERS.map((ch, idx) => (
            <button
              key={ch.id}
              type="button"
              role="tab"
              aria-selected={activeStep === idx}
              className={`df-ritual-tab ${activeStep === idx ? 'is-active' : ''}`}
              onClick={() => selectChapter(idx, true)}
            >
              <span className="df-ritual-tab-num">{ch.stepNumber}</span>
              <span className="df-ritual-tab-label">{ch.tag}</span>
            </button>
          ))}
        </div>

        {/* Two-Column Editorial Scrollytelling Layout */}
        <div className="df-ritual-grid">
          {/* Left Column: Narrative Chapters */}
          <div className="df-ritual-chapters">
            {CHAPTERS.map((chapter, index) => (
              <article
                key={chapter.id}
                ref={(el) => {
                  chapterRefs.current[index] = el;
                }}
                className={`df-ritual-chapter ${activeStep === index ? 'is-active' : ''}`}
                onClick={() => setActiveStep(index)}
              >
                <div className="df-chapter-kicker-row">
                  <span className="df-chapter-num">{chapter.stepNumber}</span>
                  <span className="df-chapter-tag">{chapter.tag}</span>
                </div>

                <h3 className="df-chapter-title">{chapter.title}</h3>
                <p className="df-chapter-lead">{chapter.lead}</p>
                <p className="df-chapter-body">{chapter.body}</p>

                <div className="df-chapter-takeaway">
                  <span className="df-takeaway-rule" aria-hidden="true" />
                  <span>{chapter.keyTakeaway}</span>
                </div>

                <div className="chapter-step-nav-row">
                  {index > 0 && (
                    <button
                      type="button"
                      className="btn-story-step prev"
                      onClick={(e) => {
                        e.stopPropagation();
                        selectChapter(index - 1, true);
                      }}
                    >
                      ← {CHAPTERS[index - 1].tag}
                    </button>
                  )}
                  {index < CHAPTERS.length - 1 ? (
                    <button
                      type="button"
                      className="btn-story-step next"
                      onClick={(e) => {
                        e.stopPropagation();
                        selectChapter(index + 1, true);
                      }}
                    >
                      Next: {CHAPTERS[index + 1].tag} →
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-story-step cta"
                      onClick={(e) => {
                        e.stopPropagation();
                        onStartPlanning();
                      }}
                    >
                      Shape your own day →
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* Right Column: Editorial Folio Plate (Zero macOS dots) */}
          <div className="df-ritual-stage-col">
            <div className="df-ritual-sticky-plate">
              <div className="df-plate-photo-banner">
                <img
                  src={currentChapter.moodImage}
                  alt={currentChapter.moodCaption}
                  width={720}
                  height={260}
                  decoding="async"
                  className="df-plate-photo-img"
                />
                <div className="df-plate-photo-overlay">
                  <span className="df-plate-folio-tag">{currentChapter.moodCaption}</span>
                </div>
              </div>

              <div className="df-plate-header">
                <div className="df-plate-title-group">
                  <span className="df-plate-dot" aria-hidden="true" />
                  <span className="df-plate-title">Dayform Atelier · {currentChapter.tag}</span>
                </div>
                <div className="stage-step-controls">
                  <button
                    type="button"
                    className="stage-step-btn"
                    onClick={() => activeStep > 0 && selectChapter(activeStep - 1, false)}
                    disabled={activeStep === 0}
                    aria-label="Previous movement"
                  >
                    ‹
                  </button>
                  <span className="df-plate-counter">0{activeStep + 1} / 06</span>
                  <button
                    type="button"
                    className="stage-step-btn"
                    onClick={() => activeStep < CHAPTERS.length - 1 && selectChapter(activeStep + 1, false)}
                    disabled={activeStep === CHAPTERS.length - 1}
                    aria-label="Next movement"
                  >
                    ›
                  </button>
                </div>
              </div>

              <div className="stage-canvas-content df-plate-body">
                {/* Scene 1 */}
                <div className={`scene-visual scene-1 ${activeStep === 0 ? 'active' : 'inactive'}`}>
                  <div className="scene-label">Example Outing Brief</div>
                  <div className="intention-mock-bubble">
                    <p className="intention-text">
                      “Something unhurried this <span className="highlight-tag">Saturday</span> with{' '}
                      <span className="highlight-tag">4 friends</span> in{' '}
                      <span className="highlight-tag">Cape Town</span> under{' '}
                      <span className="highlight-tag">R500</span> total.”
                    </p>
                  </div>

                  <div className="intention-tags-row">
                    <span className="intent-chip">
                      <IconCalendar size={13} /> Saturday window
                    </span>
                    <span className="intent-chip">
                      <IconUsers size={13} /> Group of 4
                    </span>
                    <span className="intent-chip">
                      <IconWallet size={13} /> R500 ceiling
                    </span>
                  </div>

                  <div className="scene-hint-box">
                    <IconSparkles size={14} className="hint-icon" />
                    <span>Illustrative walkthrough · Real plans query verified options live.</span>
                  </div>
                </div>

                {/* Scene 2 */}
                <div className={`scene-visual scene-2 ${activeStep === 1 ? 'active' : 'inactive'}`}>
                  <div className="scene-label">Resolved Planning Geometry</div>
                  <div className="context-cards-matrix">
                    <div className="context-metric-cell">
                      <div className="metric-header">
                        <IconCalendar size={14} />
                        <span>Window</span>
                      </div>
                      <div className="metric-val">Saturday · 11:00</div>
                      <div className="metric-sub">Afternoon pacing</div>
                    </div>

                    <div className="context-metric-cell">
                      <div className="metric-header">
                        <IconMapPin size={14} />
                        <span>Area</span>
                      </div>
                      <div className="metric-val">City Bowl</div>
                      <div className="metric-sub">Walkable cluster</div>
                    </div>

                    <div className="context-metric-cell">
                      <div className="metric-header">
                        <IconUsers size={14} />
                        <span>Company</span>
                      </div>
                      <div className="metric-val">4 guests</div>
                      <div className="metric-sub">Shared table pace</div>
                    </div>

                    <div className="context-metric-cell highlight">
                      <div className="metric-header">
                        <IconWallet size={14} />
                        <span>Ceiling</span>
                      </div>
                      <div className="metric-val">R500 total</div>
                      <div className="metric-sub">~R125 per person</div>
                    </div>
                  </div>

                  <div className="scene-status-pill green">
                    <IconCheck size={14} />
                    <span>Constraints locked before candidate scoring</span>
                  </div>
                </div>

                {/* Scene 3 */}
                <div className={`scene-visual scene-3 ${activeStep === 2 ? 'active' : 'inactive'}`}>
                  <div className="scene-label">Illustrative Candidate Check</div>
                  <div className="candidates-list-preview">
                    <div className="candidate-preview-item match">
                      <div className="item-icon-box">
                        <IconUtensils size={14} />
                      </div>
                      <div className="item-info">
                        <div className="item-name-row">
                          <span className="item-name">Morning Roastery Stop</span>
                          <span className="item-score">Fits window</span>
                        </div>
                        <div className="item-badge-row">
                          <span className="item-badge open">Hours verified</span>
                          <span className="item-badge cost">~R140</span>
                        </div>
                      </div>
                      <IconCheckCircle size={16} className="item-check" />
                    </div>

                    <div className="candidate-preview-item match">
                      <div className="item-icon-box">
                        <IconPalette size={14} />
                      </div>
                      <div className="item-info">
                        <div className="item-name-row">
                          <span className="item-name">Gallery & Harbour Walk</span>
                          <span className="item-score">Walkable</span>
                        </div>
                        <div className="item-badge-row">
                          <span className="item-badge free">Public precinct</span>
                          <span className="item-badge distance">1.4 km</span>
                        </div>
                      </div>
                      <IconCheckCircle size={16} className="item-check" />
                    </div>

                    <div className="candidate-preview-item match">
                      <div className="item-icon-box">
                        <IconUtensils size={14} />
                      </div>
                      <div className="item-info">
                        <div className="item-name-row">
                          <span className="item-name">Courtyard Cacao & Tea</span>
                          <span className="item-score">In budget</span>
                        </div>
                        <div className="item-badge-row">
                          <span className="item-badge open">Open afternoon</span>
                          <span className="item-badge cost">~R280</span>
                        </div>
                      </div>
                      <IconCheckCircle size={16} className="item-check" />
                    </div>
                  </div>

                  <div className="evaluation-tally">
                    <span className="tally-item">
                      Planned: <strong>R420</strong>
                    </span>
                    <span className="tally-dot">·</span>
                    <span className="tally-item under">
                      <strong>R80 headroom preserved</strong>
                    </span>
                  </div>
                </div>

                {/* Scene 4 */}
                <div className={`scene-visual scene-4 ${activeStep === 3 ? 'active' : 'inactive'}`}>
                  <div className="scene-label">Chronological Sequence</div>
                  <div className="timeline-mock-track">
                    <div className="mock-stop-node">
                      <div className="stop-time-col">
                        <span className="stop-time">11:00</span>
                        <span className="stop-duration">60 min</span>
                      </div>
                      <div className="stop-marker" />
                      <div className="stop-card">
                        <div className="stop-title">01 · Roastery Kick-off</div>
                        <div className="stop-desc">Coffee & unhurried arrival</div>
                      </div>
                    </div>

                    <div className="mock-transit-gap">
                      <span className="gap-line" />
                      <span className="gap-label">15 min walk</span>
                      <span className="gap-line" />
                    </div>

                    <div className="mock-stop-node">
                      <div className="stop-time-col">
                        <span className="stop-time">12:15</span>
                        <span className="stop-duration">90 min</span>
                      </div>
                      <div className="stop-marker" />
                      <div className="stop-card">
                        <div className="stop-title">02 · Cultural Anchor</div>
                        <div className="stop-desc">Architecture & harbour promenade</div>
                      </div>
                    </div>

                    <div className="mock-transit-gap">
                      <span className="gap-line" />
                      <span className="gap-label">10 min transit</span>
                      <span className="gap-line" />
                    </div>

                    <div className="mock-stop-node">
                      <div className="stop-time-col">
                        <span className="stop-time">14:00</span>
                        <span className="stop-duration">60 min</span>
                      </div>
                      <div className="stop-marker" />
                      <div className="stop-card">
                        <div className="stop-title">03 · Courtyard Sweet Stop</div>
                        <div className="stop-desc">Artisanal treats within R500 ceiling</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Scene 5 */}
                <div className={`scene-visual scene-5 ${activeStep === 4 ? 'active' : 'inactive'}`}>
                  <div className="scene-label">Minimal Adaptation Diff</div>
                  <div className="tweak-incoming-bubble">
                    <div className="tweak-avatar">You</div>
                    <div className="tweak-bubble-body">“We are running 45 minutes late.”</div>
                  </div>

                  <div className="diff-timeline-preview">
                    <div className="diff-row">
                      <div className="diff-time-pair">
                        <span className="old-time">11:00</span>
                        <span className="arrow">→</span>
                        <span className="new-time">11:45</span>
                      </div>
                      <div className="diff-info">
                        <span className="diff-name">Stop 01</span>
                        <span className="diff-tag shift">Shifted +45m</span>
                      </div>
                    </div>
                    <div className="diff-row">
                      <div className="diff-time-pair">
                        <span className="old-time">12:15</span>
                        <span className="arrow">→</span>
                        <span className="new-time">13:00</span>
                      </div>
                      <div className="diff-info">
                        <span className="diff-name">Stop 02</span>
                        <span className="diff-tag shift">Shifted +45m</span>
                      </div>
                    </div>
                    <div className="diff-row">
                      <div className="diff-time-pair">
                        <span className="old-time">14:00</span>
                        <span className="arrow">→</span>
                        <span className="new-time">14:45</span>
                      </div>
                      <div className="diff-info">
                        <span className="diff-name">Stop 03</span>
                        <span className="diff-tag verified">Still within closing hours</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Scene 6 */}
                <div className={`scene-visual scene-6 ${activeStep === 5 ? 'active' : 'inactive'}`}>
                  <div className="scene-label">Saved Itinerary Companion</div>
                  <div className="execution-action-preview">
                    <div className="exec-card">
                      <div className="exec-header">
                        <div className="exec-title">Saved & Ready on Mobile</div>
                        <span className="live-pulse-badge">Directions linked</span>
                      </div>

                      <div className="exec-buttons-row">
                        <span className="mock-exec-btn primary">
                          <IconNavigation size={13} />
                          <span>Google Maps</span>
                        </span>
                        <span className="mock-exec-btn">
                          <IconPhone size={13} />
                          <span>Venue details</span>
                        </span>
                      </div>
                    </div>

                    <div className="cta-invitation-box">
                      <h4 className="cta-box-title">Ready to compose your own outing?</h4>
                      <p className="cta-box-desc">
                        No registration wall—begin with a single sentence in the composer above.
                      </p>
                      <button
                        type="button"
                        className="df-btn-primary-forest"
                        onClick={() => onStartPlanning()}
                      >
                        <span>Go to planning composer</span>
                        <IconArrowRight size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
