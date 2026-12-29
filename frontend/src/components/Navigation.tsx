import React, { useState, useEffect } from 'react';
import { IconArrowRight, IconPlus, IconMenu, IconX } from './Icons';

export type AppViewMode = 'landing' | 'discover' | 'workspace' | 'library';

interface NavigationProps {
  hasActivePlan: boolean;
  isPlanning: boolean;
  onNewPlan: () => void;
  onFocusInput: () => void;
  viewMode: AppViewMode;
  onSwitchView?: (mode: AppViewMode) => void;
  savedPlansCount?: number | null;
}

export const Navigation: React.FC<NavigationProps> = ({
  hasActivePlan,
  isPlanning,
  onNewPlan,
  onFocusInput,
  viewMode,
  onSwitchView,
  savedPlansCount,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handleLinkClick = (anchorId: string) => {
    setMobileMenuOpen(false);
    if (viewMode !== 'landing' && onSwitchView) {
      onSwitchView('landing');
      setTimeout(() => {
        const elem = document.getElementById(anchorId);
        elem?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      return;
    }

    const elem = document.getElementById(anchorId);
    elem?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleWorkspaceClick = () => {
    setMobileMenuOpen(false);
    if (hasActivePlan && onSwitchView) {
      onSwitchView('workspace');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (viewMode !== 'landing' && onSwitchView) {
      onSwitchView('landing');
      setTimeout(() => onFocusInput(), 100);
    } else {
      onFocusInput();
    }
  };

  const handleHomeClick = () => {
    setMobileMenuOpen(false);
    if (viewMode !== 'landing' && onSwitchView) {
      onSwitchView('landing');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <header className={`product-nav df-editorial-nav ${isScrolled ? 'scrolled' : 'at-top'}`}>
        <div className="nav-container df-nav-inner">
          {/* Editorial Wordmark */}
          <button
            type="button"
            className="brand-group df-brand-button"
            onClick={handleHomeClick}
            aria-label="Dayform Home — The Art of Going Out"
          >
            <span className="df-brand-leaf" aria-hidden="true" />
            <span className="brand-mark df-wordmark">Dayform</span>
            <span className="brand-badge df-brand-subtitle">The Art of Going Out</span>
          </button>

          {/* Desktop Navigation */}
          <nav className="nav-links-desktop df-nav-links" aria-label="Primary navigation">
            <button
              type="button"
              className={`nav-link-item df-nav-link ${viewMode === 'landing' ? 'active' : ''}`}
              aria-current={viewMode === 'landing' ? 'page' : undefined}
              onClick={handleHomeClick}
            >
              <span>Home</span>
            </button>

            <button
              type="button"
              className={`nav-link-item df-nav-link ${viewMode === 'discover' ? 'active' : ''}`}
              aria-current={viewMode === 'discover' ? 'page' : undefined}
              onClick={() => {
                setMobileMenuOpen(false);
                onSwitchView?.('discover');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <span>Discover Cape Town</span>
            </button>

            <button
              type="button"
              className={`nav-link-item df-nav-link ${viewMode === 'workspace' ? 'active' : ''}`}
              aria-current={viewMode === 'workspace' ? 'page' : undefined}
              onClick={handleWorkspaceClick}
            >
              {hasActivePlan && <span className="active-plan-dot" aria-hidden="true" />}
              <span>{hasActivePlan ? 'Active Itinerary' : 'Workspace'}</span>
            </button>

            <button
              type="button"
              className="nav-link-item df-nav-link"
              onClick={() => handleLinkClick('how-it-works')}
            >
              <span>The Ritual</span>
            </button>

            <button
              type="button"
              className="nav-link-item df-nav-link"
              onClick={() => handleLinkClick('capabilities')}
            >
              <span>Craft</span>
            </button>

            <button
              type="button"
              className={`nav-link-item df-nav-link ${viewMode === 'library' ? 'active' : ''}`}
              aria-current={viewMode === 'library' ? 'page' : undefined}
              onClick={() => {
                setMobileMenuOpen(false);
                onSwitchView?.('library');
              }}
            >
              <span>Saved Plans</span>
              {typeof savedPlansCount === 'number' && savedPlansCount > 0 && (
                <span className="df-nav-count-pill">{savedPlansCount}</span>
              )}
            </button>
          </nav>

          {/* Right Action Cluster */}
          <div className="nav-right df-nav-actions">
            {hasActivePlan ? (
              <button
                type="button"
                className="nav-action-button df-btn-nav-primary"
                onClick={onNewPlan}
                disabled={isPlanning}
              >
                <IconPlus size={14} />
                <span>New outing</span>
              </button>
            ) : (
              <button
                type="button"
                className="nav-action-button df-btn-nav-primary"
                onClick={onFocusInput}
              >
                <span>Shape a day</span>
                <IconArrowRight size={14} className="nav-btn-arrow" />
              </button>
            )}

            <button
              type="button"
              className="mobile-menu-toggle df-mobile-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <IconX size={20} /> : <IconMenu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="mobile-nav-overlay df-mobile-overlay" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="mobile-nav-sheet df-mobile-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-nav-header df-mobile-header">
              <button type="button" className="brand-group df-brand-button" onClick={handleHomeClick}>
                <span className="df-brand-leaf" aria-hidden="true" />
                <span className="brand-mark df-wordmark">Dayform</span>
              </button>
              <button
                type="button"
                className="mobile-close-btn df-mobile-close"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
              >
                <IconX size={20} />
              </button>
            </div>

            <nav className="mobile-nav-links df-mobile-links" aria-label="Mobile navigation">
              <button
                type="button"
                className={`mobile-nav-item df-mobile-link ${viewMode === 'landing' ? 'highlight' : ''}`}
                aria-current={viewMode === 'landing' ? 'page' : undefined}
                onClick={handleHomeClick}
              >
                <div>
                  <span className="df-mobile-link-title">Home & Composer</span>
                  <span className="df-mobile-link-sub">Describe an outing in plain words</span>
                </div>
                <IconArrowRight size={16} />
              </button>

              <button
                type="button"
                className={`mobile-nav-item df-mobile-link ${viewMode === 'discover' ? 'highlight' : ''}`}
                aria-current={viewMode === 'discover' ? 'page' : undefined}
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSwitchView?.('discover');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <div>
                  <span className="df-mobile-link-title">Discover Cape Town</span>
                  <span className="df-mobile-link-sub">85 curated places &amp; 14 editorial collections</span>
                </div>
                <IconArrowRight size={16} />
              </button>

              <button
                type="button"
                className={`mobile-nav-item df-mobile-link ${viewMode === 'workspace' ? 'highlight' : ''}`}
                aria-current={viewMode === 'workspace' ? 'page' : undefined}
                onClick={handleWorkspaceClick}
              >
                <div>
                  <span className="df-mobile-link-title">
                    {hasActivePlan ? 'Active Itinerary' : 'Planning Workspace'}
                  </span>
                  <span className="df-mobile-link-sub">
                    {hasActivePlan ? 'Return to the day you are shaping' : 'Start shaping a new plan'}
                  </span>
                </div>
                <IconArrowRight size={16} />
              </button>

              <button
                type="button"
                className={`mobile-nav-item df-mobile-link ${viewMode === 'library' ? 'highlight' : ''}`}
                aria-current={viewMode === 'library' ? 'page' : undefined}
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSwitchView?.('library');
                }}
              >
                <div>
                  <span className="df-mobile-link-title">
                    Saved Plans
                    {typeof savedPlansCount === 'number' && savedPlansCount > 0
                      ? ` (${savedPlansCount})`
                      : ''}
                  </span>
                  <span className="df-mobile-link-sub">Your personal Cape Town outing archive</span>
                </div>
                <IconArrowRight size={16} />
              </button>

              <button
                type="button"
                className="mobile-nav-item df-mobile-link"
                onClick={() => handleLinkClick('inspiration-gallery')}
              >
                <div>
                  <span className="df-mobile-link-title">Outing Inspiration</span>
                  <span className="df-mobile-link-sub">Six curated Cape Town moods</span>
                </div>
                <IconArrowRight size={16} />
              </button>

              <button
                type="button"
                className="mobile-nav-item df-mobile-link"
                onClick={() => handleLinkClick('how-it-works')}
              >
                <div>
                  <span className="df-mobile-link-title">The Ritual</span>
                  <span className="df-mobile-link-sub">How an intention becomes a timed itinerary</span>
                </div>
                <IconArrowRight size={16} />
              </button>

              <button
                type="button"
                className="mobile-nav-item df-mobile-link"
                onClick={() => handleLinkClick('capabilities')}
              >
                <div>
                  <span className="df-mobile-link-title">Craft & Reliability</span>
                  <span className="df-mobile-link-sub">Budgets, transitions, and live adjustments</span>
                </div>
                <IconArrowRight size={16} />
              </button>
            </nav>

            <div className="mobile-nav-footer df-mobile-footer">
              <p className="df-mobile-colophon">Cape Town · Natural-language itinerary design</p>
              {hasActivePlan ? (
                <button
                  type="button"
                  className="mobile-cta-btn df-btn-forest-full"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNewPlan();
                  }}
                >
                  <IconPlus size={16} />
                  <span>Start a fresh outing</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="mobile-cta-btn df-btn-forest-full"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onFocusInput();
                  }}
                >
                  <span>Shape a day</span>
                  <IconArrowRight size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
