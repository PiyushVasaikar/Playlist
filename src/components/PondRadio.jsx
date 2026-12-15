import { useEffect, useRef, useState } from 'react';
import { pondAudio, POND_TRACKS } from '../audio/pondAudio';

const DOT_COUNT = 24;

export default function PondRadio({ onHoverChange, onTrackStateChange }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [isLoop, setIsLoop] = useState(true);
  const [pulsePhase, setPulsePhase] = useState(0);
  const [customTitle, setCustomTitle] = useState(null);
  const fileInputRef = useRef(null);

  const track = POND_TRACKS[trackIndex];
  const displayTitle = customTitle || track.title;

  useEffect(() => {
    pondAudio.onTrackEnded = () => setIsPlaying(false);
    return () => {
      pondAudio.onTrackEnded = null;
    };
  }, []);

  useEffect(() => {
    onTrackStateChange?.({ isPlaying, trackId: track.id });
  }, [isPlaying, track.id, onTrackStateChange]);

  useEffect(() => {
    if (!isPlaying) return;
    const id = setInterval(() => {
      setPulsePhase((p) => (p + 1) % DOT_COUNT);
    }, 180);
    return () => clearInterval(id);
  }, [isPlaying]);

  const handleTogglePlay = () => {
    const next = pondAudio.toggle();
    setIsPlaying(next);
  };

  const handlePrev = () => {
    setCustomTitle(null);
    const nextIdx = (trackIndex - 1 + POND_TRACKS.length) % POND_TRACKS.length;
    setTrackIndex(nextIdx);
    if (isPlaying) {
      pondAudio.startTrack(nextIdx);
    }
  };

  const handleNext = () => {
    setCustomTitle(null);
    const nextIdx = (trackIndex + 1) % POND_TRACKS.length;
    setTrackIndex(nextIdx);
    if (isPlaying) {
      pondAudio.startTrack(nextIdx);
    }
  };

  const handleToggleLoop = () => {
    const nextLoop = !isLoop;
    setIsLoop(nextLoop);
    pondAudio.loop = nextLoop;
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const name = pondAudio.loadCustomFile(file);
    setCustomTitle(name);
    setIsPlaying(true);
    e.target.value = '';
  };

  return (
    <aside
      className="pond-radio-card interactive-ui"
      aria-label="Pond radio audio player"
      onMouseEnter={() => onHoverChange?.(true)}
      onMouseLeave={() => onHoverChange?.(false)}
    >
      <div className="pond-radio-top">
        <div className="pond-radio-meta">
          <div className="pond-radio-art" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="8" stroke="rgba(239,243,236,0.65)" strokeWidth="1.3" />
              <circle cx="12" cy="12" r="4" stroke="rgba(239,243,236,0.85)" strokeWidth="1.3" />
              <circle cx="12" cy="12" r="1.4" fill="#eff3ec" />
            </svg>
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="pond-radio-title">Pond radio</div>
            <div className="pond-radio-subtitle">Field recordings for small wet things.</div>
          </div>
        </div>

        {/* Droplet icon */}
        <svg
          className="pond-radio-drop"
          width="11"
          height="13"
          viewBox="0 0 12 15"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M6 1.2C6 1.2 1.4 6.5 1.4 9.6C1.4 12.1 3.45 14 6 14C8.55 14 10.6 12.1 10.6 9.6C10.6 6.5 6 1.2 6 1.2Z"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        </svg>
      </div>

      {/* Dotted waveform */}
      <div className="pond-radio-dots" aria-hidden="true">
        {Array.from({ length: DOT_COUNT }, (_, i) => {
          const lit = isPlaying
            ? (i + pulsePhase) % 5 === 0 || i <= (pulsePhase % DOT_COUNT)
            : i < 1;
          const height = isPlaying
            ? `${2.5 + Math.abs(Math.sin((i + pulsePhase) * 0.55)) * 6}px`
            : '2.5px';
          return (
            <span
              key={i}
              className={`pond-radio-dot ${lit ? 'is-lit' : ''}`}
              style={{ height }}
            />
          );
        })}
      </div>

      <div className="pond-radio-status">
        <span className="pond-radio-live">
          <span className={`pond-radio-live-dot ${isPlaying ? 'is-playing' : ''}`} />
          LIVE
        </span>
        <span style={{ maxWidth: 165, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {displayTitle}
        </span>
      </div>

      <div className="pond-radio-controls">
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            className="pond-radio-btn"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Load custom song file"
            title="Load your own MP3"
          >
            <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M6 12V3.5L13 2V10.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="4.2" cy="12.2" r="2" />
              <circle cx="11.2" cy="10.8" r="2" />
            </svg>
          </button>
        </div>
        <div className="pond-radio-center-controls">
          <button
            type="button"
            className="pond-radio-btn"
            onClick={handlePrev}
            aria-label="Previous field recording"
            title="Previous track"
          >
            <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor">
              <rect x="1.5" y="2" width="1.4" height="8" rx="0.5" />
              <path d="M10.2 2.2L4.2 6L10.2 9.8V2.2Z" />
            </svg>
          </button>

          <button
            type="button"
            className="pond-radio-play"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pause Pond radio' : 'Play Pond radio'}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
                <rect x="2" y="1.5" width="2.2" height="7" rx="0.6" />
                <rect x="5.8" y="1.5" width="2.2" height="7" rx="0.6" />
              </svg>
            ) : (
              <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" style={{ marginLeft: 1 }}>
                <path d="M2.2 1.4L8.6 5L2.2 8.6V1.4Z" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className="pond-radio-btn"
            onClick={handleNext}
            aria-label="Next field recording"
            title="Next track"
          >
            <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor">
              <path d="M1.8 2.2L7.8 6L1.8 9.8V2.2Z" />
              <rect x="9.1" y="2" width="1.4" height="8" rx="0.5" />
            </svg>
          </button>
        </div>

        <div className="pond-radio-loop-wrap">
          <button
            type="button"
            className={`pond-radio-btn ${isLoop ? 'is-active' : ''}`}
            onClick={handleToggleLoop}
            aria-label="Toggle loop"
            title="Loop recording"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M11.5 3.5H4.5C2.85 3.5 1.5 4.85 1.5 6.5V7" strokeLinecap="round" />
              <path d="M9.8 1.8L11.8 3.5L9.8 5.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4.5 12.5H11.5C13.15 12.5 14.5 11.15 14.5 9.5V9" strokeLinecap="round" />
              <path d="M6.2 14.2L4.2 12.5L6.2 10.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
