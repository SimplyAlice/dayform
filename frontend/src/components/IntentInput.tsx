import React, { useState, useRef, useImperativeHandle, forwardRef } from 'react';
import type { CreatePlanFromIntentOptions } from '../api/planning';
import { getCapeTownCalendarDate } from '../utils/itineraryBuilder';
import { HERO_EDITORIAL_MEDIA, QUICK_INSPIRATION_CARDS } from '../utils/editorialMedia';
import {
  DESTINATION_AREA_PRESETS,
  STARTING_POINT_PRESETS,
  composeRequestWithDestination,
  detectDestinationFromIntent,
  evaluateTwoLocationInputs,
} from '../utils/locationUtils';
import {
  IconArrowRight,
  IconNavigation,
  IconMapPin,
  IconAlertCircle,
  IconClock,
  IconWallet,
  IconCompass,
} from './Icons';

export interface IntentBriefSeed {
  intent: string;
  destinationArea?: string;
  origin?: string;
  openDecisionStep?: boolean;
}

export const ORIGIN_INPUT_PLACEHOLDER = 'e.g. Observatory, CBD';
export const DESTINATION_INPUT_PLACEHOLDER = 'e.g. Gardens, Kalk Bay';

export interface IntentInputHandle {
  focus: () => void;
  setIntent: (text: string) => void;
  setBrief?: (seed: IntentBriefSeed) => void;
  reset?: () => void;
}

export interface IntentSubmitRouteMeta {
  rawIntent: string;
  destinationArea?: string | null;
}

interface IntentInputProps {
  onSubmit: (
    intent: string,
    origin?: string,
    startTime?: string,
    transportPreference?: string,
    options?: CreatePlanFromIntentOptions,
    routeMeta?: IntentSubmitRouteMeta
  ) => void;
  isLoading: boolean;
  defaultValue?: string;
  onOpenDiscovery?: () => void;
}

const COMPOSER_WHISPERS = [
  {
    label: 'Slow morning in Gardens under R250',
    prompt: 'A slow morning over specialty coffee and pastries somewhere sunlit in Gardens under R250',
  },
  {
    label: 'Lunch & galleries for two under R600',
    prompt: 'A relaxed lunch and an afternoon wandering galleries in Cape Town for two people under R600',
  },
  {
    label: 'Sheltered rainy-day plan with friends',
    prompt: 'An indoor afternoon in Cape Town with three friends because of rain, good food and coffee under R750',
  },
];

function inferTimeChoiceFromIntent(text: string): 'morning' | 'afternoon' | 'evening' {
  const lower = (text || '').toLowerCase();
  if (/\b(dinner|evening|tonight|night|date night|sunset|late|cocktails|bars?)\b/.test(lower)) {
    return 'evening';
  }
  if (/\b(lunch|afternoon|midday|matinee)\b/.test(lower)) {
    return 'afternoon';
  }
  return 'morning';
}

export const IntentInput = forwardRef<IntentInputHandle, IntentInputProps>(
  ({ onSubmit, isLoading, defaultValue = '', onOpenDiscovery }, ref) => {
    const [intent, setIntent] = useState(defaultValue);
    const [step, setStep] = useState<'intent' | 'decision'>('intent');
    const [originDraft, setOriginDraft] = useState('');
    const [destinationDraft, setDestinationDraft] = useState(() =>
      detectDestinationFromIntent(defaultValue)
    );
    const [destinationTouched, setDestinationTouched] = useState(false);
    const [transportChoice, setTransportChoice] = useState<string>('');
    const [dateChoice, setDateChoice] = useState<'today' | 'tomorrow' | 'custom'>('today');
    const [dateTouched, setDateTouched] = useState(false);
    const [customDate, setCustomDate] = useState(() => getCapeTownCalendarDate());
    const [timeChoice, setTimeChoice] = useState<'morning' | 'afternoon' | 'evening' | 'custom'>(() =>
      inferTimeChoiceFromIntent(defaultValue)
    );
    const [timeTouched, setTimeTouched] = useState(false);
    const [customTime, setCustomTime] = useState('10:00');
    const [isLocating, setIsLocating] = useState(false);
    const [locationError, setLocationError] = useState<string | null>(null);
    const [isFocused, setIsFocused] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const locationInputRef = useRef<HTMLInputElement>(null);
    const composerCardRef = useRef<HTMLDivElement>(null);

    useImperativeHandle(ref, () => ({
      focus: () => {
        if (step === 'intent' && textareaRef.current) {
          textareaRef.current.focus();
          composerCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (step === 'decision' && locationInputRef.current) {
          locationInputRef.current.focus();
          composerCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      },
      setIntent: (text: string) => {
        setIntent(text);
        setDestinationDraft(detectDestinationFromIntent(text));
        setDestinationTouched(false);
        setTimeChoice(inferTimeChoiceFromIntent(text));
        setDateTouched(false);
        setTimeTouched(false);
        setStep('intent');
        composerCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => textareaRef.current?.focus(), 120);
      },
      setBrief: (seed: IntentBriefSeed) => {
        setIntent(seed.intent);
        if (seed.destinationArea !== undefined) {
          setDestinationDraft(
            seed.destinationArea === 'Cape Town' ? '' : seed.destinationArea
          );
          setDestinationTouched(Boolean(seed.destinationArea));
        } else {
          setDestinationDraft(detectDestinationFromIntent(seed.intent));
          setDestinationTouched(false);
        }
        if (seed.origin !== undefined) {
          setOriginDraft(seed.origin);
        }
        setTimeChoice(inferTimeChoiceFromIntent(seed.intent));
        setDateTouched(false);
        setTimeTouched(false);
        setLocationError(null);
        setStep(seed.openDecisionStep && seed.intent.trim() ? 'decision' : 'intent');
        composerCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => {
          if (seed.openDecisionStep && seed.intent.trim()) {
            locationInputRef.current?.focus();
          } else {
            textareaRef.current?.focus();
          }
        }, 120);
      },
      reset: () => {
        setIntent('');
        setStep('intent');
        setOriginDraft('');
        setDestinationDraft('');
        setDestinationTouched(false);
        setTransportChoice('');
        setDateChoice('today');
        setCustomDate(getCapeTownCalendarDate());
        setTimeChoice('morning');
        setDateTouched(false);
        setTimeTouched(false);
        setLocationError(null);
      },
    }));

    const computeIsoStartTime = (): string => {
      let targetDateStr = getCapeTownCalendarDate();
      if (dateChoice === 'tomorrow') {
        const [y, m, d] = targetDateStr.split('-').map(Number);
        const tomorrowUtc = new Date(Date.UTC(y, m - 1, d + 1));
        targetDateStr = tomorrowUtc.toISOString().slice(0, 10);
      } else if (dateChoice === 'custom' && customDate) {
        targetDateStr = customDate;
      }

      let hour = 10;
      let minute = 0;
      if (timeChoice === 'afternoon') {
        hour = 14;
      } else if (timeChoice === 'evening') {
        hour = 19;
      } else if (timeChoice === 'custom' && customTime) {
        const timeParts = customTime.split(':');
        if (timeParts.length >= 2) {
          hour = Number(timeParts[0]);
          minute = Number(timeParts[1]);
        }
      }

      const hh = String(hour).padStart(2, '0');
      const min = String(minute).padStart(2, '0');
      return `${targetDateStr}T${hh}:${min}:00+02:00`;
    };

    const handleSubmit = (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      const trimmed = intent.trim();
      if (!trimmed || isLoading) return;

      if (!destinationTouched) {
        const inferredDest = detectDestinationFromIntent(trimmed);
        if (inferredDest) {
          setDestinationDraft(inferredDest);
        }
      }
      if (!timeTouched) {
        setTimeChoice(inferTimeChoiceFromIntent(trimmed));
      }
      setLocationError(null);
      setStep('decision');
      setTimeout(() => locationInputRef.current?.focus(), 100);
    };

    const handleFinalDraftSubmit = () => {
      const trimmedIntent = intent.trim();
      if (!trimmedIntent || isLoading) return;
      const finalOrigin = originDraft.trim() ? originDraft.trim() : undefined;
      const { synthesizedRequest, effectiveDestination } = composeRequestWithDestination(
        trimmedIntent,
        destinationDraft
      );
      const hasExplicitWhenOverride = dateTouched || timeTouched;
      const isoTime = hasExplicitWhenOverride ? computeIsoStartTime() : undefined;
      onSubmit(
        synthesizedRequest,
        finalOrigin,
        isoTime,
        transportChoice || undefined,
        hasExplicitWhenOverride
          ? { overrideDate: dateTouched, overrideTime: timeTouched }
          : undefined,
        {
          rawIntent: trimmedIntent,
          destinationArea: effectiveDestination,
        }
      );
    };

    const handleDetectLocation = () => {
      if (!navigator.geolocation) {
        setLocationError('Geolocation is not supported by your browser. Please type your neighbourhood below.');
        return;
      }
      setIsLocating(true);
      setLocationError(null);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setIsLocating(false);
          const coords = `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
          setOriginDraft(coords);
        },
        (err) => {
          setIsLocating(false);
          let msg = 'Could not access location. Please type your neighbourhood or suburb below.';
          if (err.code === 1) {
            msg = 'Location permission was denied. Please type your neighbourhood below.';
          }
          setLocationError(msg);
        },
        { timeout: 8000, enableHighAccuracy: true }
      );
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    };

    const handlePopulateComposer = (promptText: string, advanceToDecision = false) => {
      setIntent(promptText);
      setDestinationDraft(detectDestinationFromIntent(promptText));
      setDestinationTouched(false);
      setDateChoice('today');
      setCustomDate(getCapeTownCalendarDate());
      setTimeChoice(inferTimeChoiceFromIntent(promptText));
      setDateTouched(false);
      setTimeTouched(false);
      setLocationError(null);

      if (advanceToDecision) {
        setStep('decision');
        composerCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => locationInputRef.current?.focus(), 140);
      } else {
        setStep('intent');
        composerCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => textareaRef.current?.focus(), 140);
      }
    };

    const twoLocationStatus = evaluateTwoLocationInputs(originDraft, destinationDraft);

    return (
      <>
        <section id="hero-input" className="df-hero-section">
          <div className="df-hero-shell">
            {/* Left Column: Editorial Headline + Centrepiece Planning Composer */}
            <div className="df-hero-copy-col">
              <div className="df-hero-kicker-row">
                <span className="df-kicker-dot" aria-hidden="true" />
                <span className="df-hero-eyebrow">Cape Town · Outing Design & Itinerary Studio</span>
              </div>

              <h1 className="df-hero-headline">
                Make room for a day <em>well spent.</em>
              </h1>

              <p className="df-hero-lead">
                Describe the outing you have in mind—who is coming, the mood, a favourite neighbourhood, or what you
                would like to spend. Dayform shapes a coherent itinerary around real hours, transitions, and budget.
              </p>

              {/* Centrepiece Planning Composer */}
              <div
                ref={composerCardRef}
                className={`df-composer-sheet df-light ${isFocused ? 'is-focused' : ''} ${
                  isLoading ? 'is-loading' : ''
                }`}
              >
                {step === 'intent' ? (
                  <form onSubmit={handleSubmit} className="df-composer-form">
                    <div className="df-composer-top-bar">
                      <span className="df-composer-label">Planning Composer</span>
                      <span className="df-composer-locale">Natural language · ZAR aware</span>
                    </div>

                    <div className="df-composer-field-wrap">
                      <label htmlFor="intent-input" className="df-sr-only">
                        Describe the outing you want in your own words
                      </label>
                      <textarea
                        id="intent-input"
                        ref={textareaRef}
                        className="df-composer-textarea"
                        rows={3}
                        value={intent}
                        onChange={(e) => {
                          const val = e.target.value;
                          setIntent(val);
                          if (!destinationTouched) {
                            setDestinationDraft(detectDestinationFromIntent(val));
                          }
                          setDateTouched(false);
                          setTimeTouched(false);
                        }}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => setIsFocused(false)}
                        onKeyDown={handleKeyDown}
                        placeholder="e.g. Lunch somewhere sunlit in the Southern Suburbs under R500, followed by a quiet walk…"
                        disabled={isLoading}
                      />
                    </div>

                    {/* Distinct Two-Location Route Inputs (Phase 7): Starting Point vs Destination Area */}
                    <div className="df-two-location-grid" role="group" aria-label="Starting point and destination area">
                      <div className="df-loc-field-card is-origin">
                        <div className="df-loc-field-head">
                          <label htmlFor="composer-origin-input" className="df-loc-field-label">
                            <IconNavigation size={12} />
                            <span>Starting point</span>
                          </label>
                          <button
                            type="button"
                            className="df-loc-gps-mini"
                            onClick={handleDetectLocation}
                            disabled={isLoading || isLocating}
                          >
                            {isLocating ? 'Locating…' : 'Use GPS'}
                          </button>
                        </div>
                        <input
                          id="composer-origin-input"
                          type="text"
                          className="df-loc-compact-input"
                          placeholder={ORIGIN_INPUT_PLACEHOLDER}
                          value={originDraft}
                          onChange={(e) => setOriginDraft(e.target.value)}
                          disabled={isLoading || isLocating}
                        />
                      </div>

                      <div className="df-loc-route-connector" aria-hidden="true">
                        <IconArrowRight size={14} />
                      </div>

                      <div className="df-loc-field-card is-destination">
                        <div className="df-loc-field-head">
                          <label htmlFor="composer-destination-input" className="df-loc-field-label">
                            <IconMapPin size={12} />
                            <span>Destination / area</span>
                          </label>
                          {destinationDraft && (
                            <button
                              type="button"
                              className="df-loc-gps-mini"
                              onClick={() => {
                                setDestinationDraft('');
                                setDestinationTouched(true);
                              }}
                            >
                              City-wide
                            </button>
                          )}
                        </div>
                        <input
                          id="composer-destination-input"
                          type="text"
                          list="df-cape-town-areas-list"
                          className="df-loc-compact-input"
                          placeholder={DESTINATION_INPUT_PLACEHOLDER}
                          value={destinationDraft}
                          onChange={(e) => {
                            setDestinationDraft(e.target.value);
                            setDestinationTouched(true);
                          }}
                          disabled={isLoading}
                        />
                      </div>
                    </div>

                    <datalist id="df-cape-town-areas-list">
                      {DESTINATION_AREA_PRESETS.filter((p) => p.engineToken).map((p) => (
                        <option key={p.id} value={p.engineToken}>
                          {p.label} — {p.regionHint}
                        </option>
                      ))}
                    </datalist>

                    {locationError && (
                      <div className="location-error-alert df-inline-alert" role="alert">
                        <IconAlertCircle size={14} />
                        <span>{locationError}</span>
                      </div>
                    )}

                    {twoLocationStatus.helperNote && (
                      <p className="df-two-location-note">{twoLocationStatus.helperNote}</p>
                    )}

                    {/* Teaching Examples */}
                    <div className="df-composer-whispers" aria-label="Example prompts">
                      <span className="df-whispers-prefix">Try asking:</span>
                      <div className="df-whispers-list">
                        {COMPOSER_WHISPERS.map((w) => (
                          <button
                            key={w.label}
                            type="button"
                            className={`df-whisper-chip ${intent === w.prompt ? 'is-selected' : ''}`}
                            onClick={() => handlePopulateComposer(w.prompt, false)}
                            disabled={isLoading}
                          >
                            {w.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="df-composer-footer">
                      <div className="df-composer-footer-left">
                        <span className="df-composer-hint">Press Enter to continue · Shift + Enter for a new line</span>
                        {onOpenDiscovery && (
                          <button
                            type="button"
                            className="df-composer-discover-link"
                            onClick={onOpenDiscovery}
                          >
                            <IconCompass size={13} />
                            <span>Not sure where yet? Explore places across all of Cape Town →</span>
                          </button>
                        )}
                      </div>

                      <button
                        type="submit"
                        className="df-btn-primary-forest df-composer-submit"
                        disabled={isLoading || !intent.trim()}
                      >
                        {isLoading ? (
                          <span className="cta-loading-state">
                            <span className="cta-spinner" />
                            <span>Reading your day…</span>
                          </span>
                        ) : (
                          <span className="cta-label-state">
                            <span>Shape my day</span>
                            <IconArrowRight size={16} className="cta-arrow" />
                          </span>
                        )}
                      </button>
                    </div>
                  </form>
                ) : (
                  /* Pre-Draft Decision Atelier Sheet */
                  <div className="predraft-decision-box df-predraft-sheet">
                    <div className="df-predraft-header">
                      <div className="df-predraft-eyebrow">
                        <IconMapPin size={13} />
                        <span>Finishing touches</span>
                      </div>
                      <h2 className="df-predraft-title">Confirm your route &amp; timing</h2>
                      <p className="df-predraft-intent-preview">“{intent}”</p>
                      <div className="df-predraft-route-summary" aria-label="Selected route">
                        <span className="df-route-pill is-origin">
                          <IconNavigation size={11} />
                          <span>From: {originDraft.trim() || 'Unset (optional)'}</span>
                        </span>
                        <IconArrowRight size={12} />
                        <span className="df-route-pill is-dest">
                          <IconMapPin size={11} />
                          <span>To: {destinationDraft.trim() || 'Anywhere in Cape Town'}</span>
                        </span>
                      </div>
                    </div>

                    {locationError && (
                      <div className="location-error-alert df-inline-alert" role="alert">
                        <IconAlertCircle size={14} />
                        <span>{locationError}</span>
                      </div>
                    )}

                    {/* 1. Starting Location (Current Location / Starting Point) */}
                    <div className="predraft-decision-block df-decision-group df-loc-group-origin">
                      <div className="df-decision-label-row">
                        <span className="predraft-decision-label">
                          1. Current location / starting point — Where are you starting?
                        </span>
                        <button
                          type="button"
                          className="df-btn-locate-inline"
                          onClick={handleDetectLocation}
                          disabled={isLoading || isLocating}
                        >
                          {isLocating ? (
                            <>
                              <span className="cta-spinner mini" />
                              <span>Locating…</span>
                            </>
                          ) : (
                            <>
                              <IconNavigation size={13} />
                              <span>Use current location</span>
                            </>
                          )}
                        </button>
                      </div>

                      <input
                        ref={locationInputRef}
                        type="text"
                        className="df-text-input"
                        placeholder="Starting suburb or address (e.g. Observatory, Cape Town CBD, Sea Point…)"
                        value={originDraft}
                        onChange={(e) => setOriginDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleFinalDraftSubmit();
                          }
                        }}
                        disabled={isLoading || isLocating}
                        aria-label="Current location or starting point"
                      />

                      <div className="df-chip-row">
                        {STARTING_POINT_PRESETS.map((suburb) => (
                          <button
                            key={suburb}
                            type="button"
                            className={`df-choice-pill ${originDraft === suburb ? 'is-active' : ''}`}
                            onClick={() => setOriginDraft(originDraft === suburb ? '' : suburb)}
                            disabled={isLoading || isLocating}
                          >
                            {suburb}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 2. Destination / Intended Area */}
                    <div className="predraft-decision-block df-decision-group df-loc-group-dest">
                      <div className="df-decision-label-row">
                        <span className="predraft-decision-label">
                          2. Destination / intended area — Where do you want to go?
                        </span>
                        {destinationDraft && (
                          <button
                            type="button"
                            className="df-btn-locate-inline"
                            onClick={() => {
                              setDestinationDraft('');
                              setDestinationTouched(true);
                            }}
                            disabled={isLoading}
                          >
                            <span>Anywhere in Cape Town</span>
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        list="df-cape-town-areas-list"
                        className="df-text-input"
                        placeholder="Intended neighbourhood or area (e.g. Khayelitsha, Langa, Gugulethu, Gardens, Kalk Bay…)"
                        value={destinationDraft}
                        onChange={(e) => {
                          setDestinationDraft(e.target.value);
                          setDestinationTouched(true);
                        }}
                        onKeyDown={(e) => {
                          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleFinalDraftSubmit();
                          }
                        }}
                        disabled={isLoading}
                        aria-label="Destination or intended area"
                      />

                      <div className="df-chip-row">
                        {DESTINATION_AREA_PRESETS.filter((p) => p.engineToken).map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            className={`df-choice-pill ${
                              destinationDraft.toLowerCase() === preset.engineToken.toLowerCase()
                                ? 'is-active'
                                : ''
                            }`}
                            onClick={() => {
                              const next =
                                destinationDraft.toLowerCase() === preset.engineToken.toLowerCase()
                                  ? ''
                                  : preset.engineToken;
                              setDestinationDraft(next);
                              setDestinationTouched(true);
                            }}
                            disabled={isLoading}
                          >
                            {preset.engineToken}
                          </button>
                        ))}
                      </div>

                      {twoLocationStatus.helperNote && (
                        <p className="df-two-location-note">{twoLocationStatus.helperNote}</p>
                      )}
                    </div>

                    {/* 2. Getting Around */}
                    <div className="predraft-decision-block df-decision-group">
                      <span className="predraft-decision-label">How would you like to get around?</span>
                      <div className="df-chip-row" role="group" aria-label="Transport choice">
                        {[
                          { key: '', label: 'Best fit' },
                          { key: 'walking', label: 'Walk' },
                          { key: 'transit', label: 'Public transit' },
                          { key: 'uber', label: 'Ride-hailing' },
                        ].map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            className={`df-choice-pill ${transportChoice === opt.key ? 'is-active' : ''}`}
                            onClick={() => setTransportChoice(opt.key)}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 3. Timing */}
                    <div className="predraft-decision-block df-decision-group">
                      <span className="predraft-decision-label">When are you going?</span>
                      <div className="df-when-stack">
                        <div className="df-chip-row" role="group" aria-label="Day choice">
                          {(['today', 'tomorrow', 'custom'] as const).map((choice) => (
                            <button
                              key={choice}
                              type="button"
                              className={`df-choice-pill ${dateChoice === choice ? 'is-active' : ''}`}
                              onClick={() => {
                                setDateChoice(choice);
                                setDateTouched(true);
                              }}
                            >
                              {choice === 'today' ? 'Today' : choice === 'tomorrow' ? 'Tomorrow' : 'Pick a date'}
                            </button>
                          ))}
                          {dateChoice === 'custom' && (
                            <input
                              type="date"
                              className="df-datetime-input"
                              value={customDate}
                              min={getCapeTownCalendarDate()}
                              onChange={(e) => {
                                setCustomDate(e.target.value);
                                setDateTouched(true);
                              }}
                              aria-label="Pick custom date"
                            />
                          )}
                        </div>

                        <div className="df-chip-row" role="group" aria-label="Time of day choice">
                          {(['morning', 'afternoon', 'evening', 'custom'] as const).map((choice) => (
                            <button
                              key={choice}
                              type="button"
                              className={`df-choice-pill ${timeChoice === choice ? 'is-active' : ''}`}
                              onClick={() => {
                                setTimeChoice(choice);
                                setTimeTouched(true);
                              }}
                            >
                              {choice === 'morning'
                                ? 'Morning'
                                : choice === 'afternoon'
                                  ? 'Afternoon'
                                  : choice === 'evening'
                                    ? 'Evening'
                                    : 'Specific time'}
                            </button>
                          ))}
                          {timeChoice === 'custom' && (
                            <input
                              type="time"
                              className="df-datetime-input"
                              value={customTime}
                              onChange={(e) => {
                                setCustomTime(e.target.value);
                                setTimeTouched(true);
                              }}
                              aria-label="Pick custom time"
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="df-predraft-actions">
                      <button
                        type="button"
                        className="df-btn-ghost"
                        onClick={() => setStep('intent')}
                        disabled={isLoading}
                      >
                        ← Edit wording
                      </button>

                      <button
                        type="button"
                        className="df-btn-primary-forest"
                        disabled={isLoading}
                        onClick={handleFinalDraftSubmit}
                      >
                        {isLoading ? (
                          <span className="cta-loading-state">
                            <span className="cta-spinner" />
                            <span>Assembling itinerary…</span>
                          </span>
                        ) : (
                          <span className="cta-label-state">
                            <span>Draft itinerary</span>
                            <IconArrowRight size={16} className="cta-arrow" />
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Subtle Trust & Capability Strip */}
              <div className="df-hero-pillars" aria-label="Planning pillars">
                <div className="df-pillar-item">
                  <IconClock size={14} />
                  <span>Checked against real hours</span>
                </div>
                <div className="df-pillar-item">
                  <IconWallet size={14} />
                  <span>Honest Rand budget ceilings</span>
                </div>
                <div className="df-pillar-item">
                  <IconCompass size={14} />
                  <span>Walk, transit & ride-hail timing</span>
                </div>
              </div>
            </div>

            {/* Right Column: Layered Photographic Cape Town Composition */}
            <div className="df-hero-visual-col">
              <div className="df-hero-photo-stage">
                <div className="df-hero-backing-card" aria-hidden="true" />
                <figure className="df-hero-figure">
                  <img
                    src={HERO_EDITORIAL_MEDIA.src}
                    alt={HERO_EDITORIAL_MEDIA.alt}
                    width={HERO_EDITORIAL_MEDIA.width}
                    height={HERO_EDITORIAL_MEDIA.height}
                    fetchPriority="high"
                    decoding="async"
                    className="df-hero-img"
                  />
                  <figcaption className="df-hero-figcaption">
                    <span className="df-figcaption-place">{HERO_EDITORIAL_MEDIA.caption}</span>
                    <span className="df-figcaption-note">Editorial plate · Cape Town</span>
                  </figcaption>
                </figure>

                {/* Layered Editorial Note */}
                <aside className="df-hero-floating-card" aria-label="How Dayform plans">
                  <span className="df-floating-kicker">An itinerary, not ten open tabs</span>
                  <p className="df-floating-copy">
                    Every stop is sequenced in chronological order with travel corridors and clear cost rollups before
                    you set out.
                  </p>
                </aside>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Inspiration Gallery — 6 Photographic Starting Points */}
        <section id="inspiration-gallery" className="df-inspiration-section" aria-labelledby="inspiration-heading">
          <div className="df-section-shell">
            <div className="df-section-header-split">
              <div>
                <span className="df-section-eyebrow">Quick Inspiration</span>
                <h2 id="inspiration-heading" className="df-section-heading">
                  Begin with a <em>Cape Town mood.</em>
                </h2>
              </div>
              <p className="df-section-subcopy">
                Choose a starting point to populate the planning composer above. You can tailor the neighbourhood,
                company, or spend before drafting.
              </p>
            </div>

            <div className="df-inspiration-grid">
              {QUICK_INSPIRATION_CARDS.map((card) => {
                const isSelected = intent === card.prompt;
                return (
                  <article
                    key={card.id}
                    className={`df-inspire-card tone-${card.accentTone} ${isSelected ? 'is-selected' : ''}`}
                  >
                    <div className="df-inspire-media">
                      <img
                        src={card.imageSrc}
                        alt={card.imageAlt}
                        width={720}
                        height={480}
                        loading="lazy"
                        decoding="async"
                        className="df-inspire-img"
                      />
                      <span className="df-inspire-folio">{card.folio}</span>
                    </div>

                    <div className="df-inspire-body">
                      <div className="df-inspire-meta-top">
                        <span className="df-inspire-mood">{card.moodLabel}</span>
                        <span className="df-inspire-meta">{card.meta}</span>
                      </div>

                      <h3 className="df-inspire-title">{card.title}</h3>
                      <p className="df-inspire-desc">{card.description}</p>

                      <div className="df-inspire-actions">
                        <button
                          type="button"
                          className="df-btn-inspire-use"
                          onClick={() => handlePopulateComposer(card.prompt, false)}
                          disabled={isLoading}
                        >
                          <span>{isSelected ? 'Loaded in composer' : 'Use in composer'}</span>
                          <IconArrowRight size={14} />
                        </button>
                        <button
                          type="button"
                          className="df-btn-inspire-quick"
                          onClick={() => handlePopulateComposer(card.prompt, true)}
                          disabled={isLoading}
                        >
                          Plan this →
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </>
    );
  }
);

IntentInput.displayName = 'IntentInput';
