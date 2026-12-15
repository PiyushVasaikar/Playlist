import { useCallback, useEffect, useState } from 'react';
import PondCanvas from './pond/PondCanvas';
import PondRadio from './components/PondRadio';
import MusicModal from './components/MusicModal';
import { DEFAULT_PLAYLISTS } from './audio/pondAudio';

const NAV_ITEMS = ['home', 'mashups', '90s', 'playlists', 'create', 'library', 'about', 'contact'];
const STORAGE_PLAYLISTS_KEY = 'playlist_pond_playlists_v1';
const STORAGE_LIKED_KEY = 'playlist_pond_liked_v1';

export default function App() {
  const [activeNav, setActiveNav] = useState('home');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUiHovered, setIsUiHovered] = useState(false);
  const [isRainActive, setIsRainActive] = useState(false);
  const [customTracks, setCustomTracks] = useState([]);

  const [playlists, setPlaylists] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PLAYLISTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const builtinById = new Map(DEFAULT_PLAYLISTS.map((pl) => [pl.id, pl]));
          const updated = parsed.map((pl) =>
            pl.builtin && builtinById.has(pl.id) ? builtinById.get(pl.id) : pl
          );
          const existingIds = new Set(updated.map((pl) => pl.id));
          const missingBuiltins = DEFAULT_PLAYLISTS.filter((pl) => !existingIds.has(pl.id));
          return [...updated, ...missingBuiltins];
        }
      }
    } catch {
      // Fallback to default playlists
    }
    return DEFAULT_PLAYLISTS;
  });

  const [likedIds, setLikedIds] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LIKED_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback
    }
    return ['ek-villain-mashup', 'arijit-singh-mashup'];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PLAYLISTS_KEY, JSON.stringify(playlists));
    } catch {
      // Ignore storage errors
    }
  }, [playlists]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LIKED_KEY, JSON.stringify(likedIds));
    } catch {
      // Ignore storage errors
    }
  }, [likedIds]);

  const handleTrackStateChange = useCallback(({ isPlaying, trackId }) => {
    setIsRainActive(isPlaying && trackId === 'light-rain');
  }, []);

  const handleNavClick = (item) => {
    setIsSearchOpen(false);
    setIsMenuOpen(false);
    setActiveNav(item);
  };

  const handleCreatePlaylist = ({ name, vibe, trackIds }) => {
    const created = {
      id: `pl-${Date.now()}`,
      name,
      vibe,
      trackIds,
      builtin: false,
    };
    setPlaylists((prev) => [created, ...prev]);
    return created;
  };

  const handleDeletePlaylist = (id) => {
    setPlaylists((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAddToPlaylist = (playlistId, trackId) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === playlistId && !p.trackIds.includes(trackId)
          ? { ...p, trackIds: [...p.trackIds, trackId] }
          : p
      )
    );
  };

  const handleRemoveFromPlaylist = (playlistId, trackId) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === playlistId
          ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId) }
          : p
      )
    );
  };

  const handleToggleLike = (trackId) => {
    setLikedIds((prev) =>
      prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [...prev, trackId]
    );
  };

  const handleUploadTracks = useCallback((added) => {
    setCustomTracks((prev) => [...added, ...prev]);
  }, []);

  const modalOpen = isSearchOpen || activeNav !== 'home';

  return (
    <main className={`murk-root ${!isUiHovered && !modalOpen ? 'pond-cursor-active' : ''}`}>
      <PondCanvas isRainActive={isRainActive} isUiHovered={isUiHovered || modalOpen} />

      <header
        className="murk-header interactive-ui"
        onMouseEnter={() => setIsUiHovered(true)}
        onMouseLeave={() => setIsUiHovered(false)}
      >
        <button
          type="button"
          className="murk-brand"
          onClick={() => handleNavClick('home')}
          aria-label="PLAYLIST home"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9.2" stroke="rgba(239,243,236,0.72)" strokeWidth="1.2" />
            <path
              d="M7.5 13.2C8.4 10.6 10.6 9.2 12.8 9.6C15.1 10 16.6 11.9 16.3 14.1C16 15.9 14.1 17 11.9 16.9C9.4 16.8 6.9 15 7.5 13.2Z"
              fill="rgba(239,243,236,0.88)"
            />
            <circle cx="10.2" cy="11.2" r="1" fill="#173227" />
            <circle cx="13.8" cy="11.4" r="1" fill="#173227" />
          </svg>
          <span className="murk-brand-word">PLAYLIST</span>
        </button>

        <nav className="murk-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = activeNav === item && !isSearchOpen;
            return (
              <button
                key={item}
                type="button"
                className={`murk-nav-link ${active ? 'is-active' : ''}`}
                onClick={() => handleNavClick(item)}
              >
                {active && <span className="murk-nav-dot" aria-hidden="true" />}
                <span>{item}</span>
              </button>
            );
          })}
        </nav>

        <div className="murk-header-actions">
          <button
            type="button"
            className="murk-icon-btn"
            aria-label="Search mashups and playlists"
            onClick={() => {
              setIsMenuOpen(false);
              setIsSearchOpen((v) => !v);
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
              <circle cx="7" cy="7" r="4.8" />
              <path d="M10.7 10.7L14 14" strokeLinecap="round" />
            </svg>
          </button>

          <button
            type="button"
            className="murk-icon-btn"
            aria-label="Open music menu"
            onClick={() => setIsMenuOpen((v) => !v)}
          >
            <svg width="15" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="1.35">
              <path d="M1.5 2.5C3.5 1.3 5.5 3.7 7.5 2.5C9.5 1.3 11.5 3.7 14.5 2.5" strokeLinecap="round" />
              <path d="M1.5 6.5C3.5 5.3 5.5 7.7 7.5 6.5C9.5 5.3 11.5 7.7 14.5 6.5" strokeLinecap="round" />
              <path d="M1.5 10.2C3.5 9 5.5 11.4 7.5 10.2C9.5 9 11.5 11.4 14.5 10.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      {isMenuOpen && (
        <div
          className="interactive-ui"
          onMouseEnter={() => setIsUiHovered(true)}
          onMouseLeave={() => setIsUiHovered(false)}
          style={{
            position: 'fixed',
            top: 68,
            right: 40,
            zIndex: 35,
            width: 190,
            padding: 8,
            borderRadius: 12,
            background: 'rgba(20, 44, 34, 0.85)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(255,255,255,0.16)',
            boxShadow: '0 14px 34px rgba(5, 14, 10, 0.4)',
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => handleNavClick(item)}
              style={{
                textAlign: 'left',
                background: activeNav === item ? 'rgba(255,255,255,0.1)' : 'transparent',
                border: 'none',
                color: '#eff3ec',
                padding: '7px 11px',
                borderRadius: 8,
                fontSize: 12.5,
                cursor: 'pointer',
              }}
            >
              {item}
            </button>
          ))}
        </div>
      )}

      <PondRadio
        onHoverChange={setIsUiHovered}
        onTrackStateChange={handleTrackStateChange}
        onUploadTracks={handleUploadTracks}
      />

      <section className="murk-hero-copy" aria-label="Introduction">
        <h1 className="murk-hero-title">
          the shallow
          <br />
          end
        </h1>
        <p className="murk-hero-subtitle">A small archive of mashups, playlists and midnight rain.</p>
      </section>

      <div className="murk-hint" aria-label="Pond interaction hints">
        Del / Backspace — pop the bubbles &nbsp;·&nbsp; Double-click — make the fish leap
      </div>

      <MusicModal
        activeSection={activeNav}
        isSearchOpen={isSearchOpen}
        playlists={playlists}
        likedIds={likedIds}
        customTracks={customTracks}
        onClose={() => {
          setIsSearchOpen(false);
          setActiveNav('home');
          setIsUiHovered(false);
        }}
        onSelectSection={(sec) => {
          setIsSearchOpen(false);
          setActiveNav(sec);
        }}
        onHoverChange={setIsUiHovered}
        onCreatePlaylist={handleCreatePlaylist}
        onDeletePlaylist={handleDeletePlaylist}
        onAddToPlaylist={handleAddToPlaylist}
        onRemoveFromPlaylist={handleRemoveFromPlaylist}
        onToggleLike={handleToggleLike}
        onUploadTracks={handleUploadTracks}
      />
    </main>
  );
}
