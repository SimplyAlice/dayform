import React from 'react';
import {
  IconSparkles,
  IconClock,
  IconWallet,
  IconRefresh,
  IconNavigation,
  IconActivity,
  IconArrowRight,
} from './Icons';

interface CapabilitiesSectionProps {
  onStartPlanning: () => void;
}

export const CapabilitiesSection: React.FC<CapabilitiesSectionProps> = ({ onStartPlanning }) => {
  const editorialPillars = [
    {
      index: '01',
      tone: 'sage',
      icon: <IconSparkles size={18} />,
      kicker: 'Natural Language',
      title: 'Understands nuance without rigid forms',
      description:
        'Mention a rainy Saturday, two kids, a quiet corner in Gardens, or an R800 limit. Dayform turns conversational context into clear constraints.',
    },
    {
      index: '02',
      tone: 'powder',
      icon: <IconClock size={18} />,
      kicker: 'Chronological Pacing',
      title: 'Real hours and travel corridors built in',
      description:
        'Every stop is timed alongside walking, MyCiTi/Metrorail transit, or ride-hail legs so you never arrive at a closing kitchen.',
    },
    {
      index: '03',
      tone: 'blush',
      icon: <IconWallet size={18} />,
      kicker: 'Honest Spend',
      title: 'Transparent Rand rollups and per-person clarity',
      description:
        'Known venue costs and transport estimates are tallied against your ceiling—and whenever a price is unverified, Dayform says so plainly.',
    },
    {
      index: '04',
      tone: 'sage',
      icon: <IconRefresh size={18} />,
      kicker: 'Gentle Adaptation',
      title: 'Reworks only what changed',
      description:
        'Ask to make a draft cheaper, shift later, or move indoors. Compare kept, rescheduled, and replaced stops before accepting.',
    },
    {
      index: '05',
      tone: 'powder',
      icon: <IconNavigation size={18} />,
      kicker: 'On the Ground',
      title: 'Directions, contacts, and completion tracking',
      description:
        'Saved itineraries surface one-tap Google Maps directions, venue links, and step-by-step checkoffs while you are out.',
    },
    {
      index: '06',
      tone: 'blush',
      icon: <IconActivity size={18} />,
      kicker: 'Live Checks',
      title: 'Weather and schedule health awareness',
      description:
        'On-demand live checks flag meaningful weather or operating changes for outdoor stops and prepare an adaptation for your review.',
    },
  ];

  return (
    <section id="capabilities" className="df-craft-section" aria-labelledby="craft-heading">
      <div className="df-section-shell">
        {/* Asymmetrical Editorial Lead Spread */}
        <div className="df-craft-lead-spread">
          <div className="df-craft-lead-copy">
            <span className="df-section-eyebrow">Craft &amp; Reliability</span>
            <h2 id="craft-heading" className="df-section-heading">
              Soft editorial calm. <em>Serious planning logic underneath.</em>
            </h2>
            <p className="df-craft-lead-text">
              Dayform pairs the warmth of a local lifestyle journal with deterministic scheduling—checking hours,
              neighbourhood geography, transport legs, and Rand budgets before proposing your day.
            </p>
            <button type="button" className="df-btn-primary-forest" onClick={onStartPlanning}>
              <span>Compose an itinerary</span>
              <IconArrowRight size={15} />
            </button>
          </div>

          <div className="df-craft-lead-gallery">
            <figure className="df-craft-plate-primary">
              <img
                src="/images/editorial/cape-town-neighborhood-stroll.webp"
                alt="Sunlit historic Cape Town street corner with pale sage shutters and Table Mountain beyond"
                width={840}
                height={472}
                loading="lazy"
                decoding="async"
                className="df-craft-img"
              />
              <figcaption className="df-craft-caption">
                Neighbourhood clustering · City Bowl, Atlantic Seaboard &amp; Southern Suburbs
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Numbered Editorial Index (Replacing generic SaaS Bento cards) */}
        <div className="df-craft-index-grid">
          {editorialPillars.map((pillar) => (
            <article key={pillar.index} className={`df-craft-entry tone-${pillar.tone}`}>
              <div className="df-craft-entry-top">
                <span className="df-craft-num">{pillar.index}</span>
                <span className="df-craft-kicker">
                  {pillar.icon}
                  <span>{pillar.kicker}</span>
                </span>
              </div>
              <h3 className="df-craft-title">{pillar.title}</h3>
              <p className="df-craft-desc">{pillar.description}</p>
            </article>
          ))}
        </div>

        {/* Closing Editorial Invitation */}
        <div className="df-craft-closing-band">
          <div className="df-closing-copy">
            <span className="df-closing-kicker">Dayform · Cape Town</span>
            <h3 className="df-closing-title">Where would you like the day to take you?</h3>
            <p className="df-closing-sub">
              Start with a plain sentence—a morning coffee, an ocean walk, or an evening table for two.
            </p>
          </div>
          <button type="button" className="df-btn-ivory-on-forest" onClick={onStartPlanning}>
            <span>Begin in the composer</span>
            <IconArrowRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
};
