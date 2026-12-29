import React from 'react';

interface FooterProps {
  onStartPlanning?: () => void;
  onOpenDiscovery?: () => void;
  onOpenLibrary?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onStartPlanning,
  onOpenDiscovery,
  onOpenLibrary,
}) => {
  return (
    <footer className="editorial-footer df-colophon-footer">
      <div className="footer-container df-footer-shell">
        <div className="footer-top-row df-footer-grid">
          <div className="footer-brand-col">
            <span className="footer-logo df-footer-wordmark">Dayform</span>
            <span className="df-footer-submark">The Art of Going Out</span>
            <p className="footer-tagline df-footer-lead">
              Thoughtful, time-aware, budget-conscious itinerary design for days well spent across Cape Town.
            </p>
          </div>

          <div className="footer-links-col">
            <span className="footer-col-title">Explore</span>
            {onStartPlanning && (
              <button type="button" className="footer-link" onClick={onStartPlanning}>
                Planning Composer
              </button>
            )}
            {onOpenDiscovery && (
              <button type="button" className="footer-link" onClick={onOpenDiscovery}>
                Cape Town Field Guide
              </button>
            )}
            <a href="#inspiration-gallery" className="footer-link">
              Outing Inspiration
            </a>
            <a href="#how-it-works" className="footer-link">
              The Planning Ritual
            </a>
            <a href="#capabilities" className="footer-link">
              Craft &amp; Reliability
            </a>
            {onOpenLibrary && (
              <button type="button" className="footer-link" onClick={onOpenLibrary}>
                Saved Plans Archive
              </button>
            )}
          </div>

          <div className="footer-links-col">
            <span className="footer-col-title">Principles</span>
            <span className="footer-meta-item">Natural-Language Outing Briefs</span>
            <span className="footer-meta-item">Verified Hours &amp; Travel Corridors</span>
            <span className="footer-meta-item">Transparent Rand Budget Rollups</span>
            <span className="footer-meta-item">Conversational Plan Adaptation</span>
          </div>
        </div>

        <div className="footer-bottom-row df-footer-bottom">
          <span className="footer-copy">
            © 2026 Dayform — The Art of Going Out. Crafted with verified places and real-world scheduling.
          </span>
          <div className="footer-system-status">
            <span className="df-footer-matcha-dot" aria-hidden="true" />
            <span>Cape Town planning engine active</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
