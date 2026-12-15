import { useEffect, useRef, useState } from 'react';
import {
  AMBIENT_TRACKS,
  BOLLYWOOD_90S,
  BOLLYWOOD_MASHUPS,
  POND_TRACKS,
  pondAudio,
} from '../audio/pondAudio';

const MOODS = ['All', 'Mashup', 'Romantic', 'Lofi', 'Arijit', 'Acoustic', 'Party'];
const MOODS_90S = ['All', '90s Mashup', 'Kumar Sanu', 'Alka & Udit', '90s Romantic'];
const VIBES = ['Rainy Romantic', 'Golden 90s Era', 'Midnight Lofi', 'Long Drive', 'Party Mix', 'Acoustic Chill'];

export default function MusicModal({
  activeSection,
  isSearchOpen,
  playlists,
  likedIds,
  customTracks,
  onClose,
  onSelectSection,
  onHoverChange,
  onCreatePlaylist,
  onDeletePlaylist,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onToggleLike,
  onUploadTracks,
}) {
  const [query, setQuery] = useState('');
  const [mashupFilterText, setMashupFilterText] = useState('');
  const [moodFilter, setMoodFilter] = useState('All');
  const [ninetiesFilterText, setNinetiesFilterText] = useState('');
  const [ninetiesMoodFilter, setNinetiesMoodFilter] = useState('All');
  const [audioState, setAudioState] = useState(() => pondAudio.getState());
  const [expandedPlaylistId, setExpandedPlaylistId] = useState(null);
  const [newName, setNewName] = useState('');
  const [newVibe, setNewVibe] = useState(VIBES[0]);
  const [selectedIds, setSelectedIds] = useState(['ek-villain-mashup', 'arijit-singh-mashup']);
  const [addingTrackId, setAddingTrackId] = useState(null);
  const uploadInputRef = useRef(null);

  useEffect(() => {
    const unsub = pondAudio.subscribe((next) => setAudioState(next));
    return unsub;
  }, []);

  if (!isSearchOpen && (!activeSection || activeSection === 'home')) {
    return null;
  }

  const allTracks = [...customTracks, ...POND_TRACKS];
  const getTrackById = (id) => allTracks.find((t) => t.id === id);

  const toggleSelectTrack = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    const cleanName = newName.trim() || `My Playlist ${playlists.length + 1}`;
    const ids = selectedIds.length > 0 ? selectedIds : ['ek-villain-mashup'];
    const created = onCreatePlaylist({
      name: cleanName,
      vibe: newVibe,
      trackIds: ids,
    });
    const tracksToPlay = ids.map(getTrackById).filter(Boolean);
    if (tracksToPlay.length > 0) {
      pondAudio.setQueue(tracksToPlay, 0, created.name, true);
    }
    setNewName('');
    onSelectSection('playlists');
    setExpandedPlaylistId(created.id);
  };

  const renderTrackRow = (track, queueSource, queueLabel, extraAction = null) => {
    const isCurrent = audioState.track?.id === track.id;
    const isLiked = likedIds.includes(track.id);

    return (
      <div key={track.id} className={`music-track-row ${isCurrent ? 'is-playing' : ''}`}>
        <button
          type="button"
          className="music-track-play"
          onClick={() => pondAudio.playTrack(track, queueSource, queueLabel)}
          title={`Play ${track.title}`}
        >
          {isCurrent && audioState.isPlaying ? '❚❚' : '▶'}
        </button>

        <div className="music-track-info" onClick={() => pondAudio.playTrack(track, queueSource, queueLabel)}>
          <div className="music-track-title">
            {track.title}
            <span className="music-mood-pill">{track.mood || 'Mix'}</span>
          </div>
          <div className="music-track-sub">{track.subtitle}</div>
        </div>

        <div className="music-track-actions">
          <button
            type="button"
            className={`music-mini-btn ${isLiked ? 'is-liked' : ''}`}
            onClick={() => onToggleLike(track.id)}
            title={isLiked ? 'Remove from Liked' : 'Like song'}
          >
            {isLiked ? '♥' : '♡'}
          </button>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="music-mini-btn"
              onClick={() => setAddingTrackId(addingTrackId === track.id ? null : track.id)}
              title="Add to playlist"
            >
              +
            </button>
            {addingTrackId === track.id && (
              <div className="music-add-popover">
                <div className="music-popover-label">Add to playlist</div>
                {playlists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    className="music-popover-item"
                    onClick={() => {
                      onAddToPlaylist(pl.id, track.id);
                      setAddingTrackId(null);
                    }}
                  >
                    <span>{pl.name}</span>
                    <span style={{ opacity: 0.6 }}>{pl.trackIds.includes(track.id) ? '✓' : '+'}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {extraAction}
        </div>
      </div>
    );
  };

  // Search view
  if (isSearchOpen) {
    const q = query.trim().toLowerCase();
    const matchedTracks = q
      ? allTracks.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            (t.subtitle || '').toLowerCase().includes(q) ||
            (t.mood || '').toLowerCase().includes(q)
        )
      : allTracks;

    return (
      <div
        className="murk-modal-backdrop interactive-ui"
        onClick={onClose}
        onMouseEnter={() => onHoverChange?.(true)}
        onMouseLeave={() => onHoverChange?.(false)}
      >
        <div className="murk-modal-card" onClick={(e) => e.stopPropagation()}>
          <div className="murk-modal-header">
            <div>
              <h2 className="murk-modal-title">search music</h2>
              <p className="music-modal-sub">Find Bollywood mashups, lofi mixes, or pond ambience.</p>
            </div>
            <button type="button" className="murk-modal-close" onClick={onClose}>
              return to pond
            </button>
          </div>
          <input
            type="text"
            className="murk-search-input"
            placeholder="Search Arijit, Kumar Sanu, Udit Narayan, Ek Villain, 90s..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <div className="music-track-list">
            {matchedTracks.map((t) => renderTrackRow(t, matchedTracks, 'Search Results'))}
          </div>
        </div>
      </div>
    );
  }

  const filterTracks = (tracks, activeMood, filterText) => {
    const byMood = activeMood === 'All' ? tracks : tracks.filter((t) => t.mood === activeMood);
    const needle = filterText.trim().toLowerCase();
    if (!needle) return byMood;
    return byMood.filter(
      (t) =>
        t.title.toLowerCase().includes(needle) ||
        (t.subtitle || '').toLowerCase().includes(needle)
    );
  };

  const visibleMashups = filterTracks(BOLLYWOOD_MASHUPS, moodFilter, mashupFilterText);
  const visible90s = filterTracks(BOLLYWOOD_90S, ninetiesMoodFilter, ninetiesFilterText);

  const likedTracks = allTracks.filter((t) => likedIds.includes(t.id));

  return (
    <div
      className="murk-modal-backdrop interactive-ui"
      onClick={onClose}
      onMouseEnter={() => onHoverChange?.(true)}
      onMouseLeave={() => onHoverChange?.(false)}
    >
      <div className="murk-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="murk-modal-header">
          <div>
            <h2 className="murk-modal-title">
              {activeSection === 'create'
                ? 'create playlist'
                : activeSection === '90s'
                  ? "90s bollywood"
                  : activeSection}
            </h2>
            <p className="music-modal-sub">
              {activeSection === 'mashups' && 'Curated non-stop Bollywood mashups ready to stream in the pond.'}
              {activeSection === '90s' && 'Golden 90s Bollywood classics & nostalgic 90s DJ mashups.'}
              {activeSection === 'playlists' && 'Play curated mixes or open and customize your own playlists.'}
              {activeSection === 'create' && 'Pick a name, choose your mood, and bundle your favorite mashups.'}
              {activeSection === 'library' && 'Your liked mashups, uploaded MP3s, and nature soundscapes.'}
              {activeSection === 'about' && 'Notes on PLAYLIST — interactive pond music & mashup studio.'}
              {activeSection === 'contact' && 'Send a mashup request or feedback down the stream.'}
            </p>
          </div>
          <button type="button" className="murk-modal-close" onClick={onClose}>
            return to pond
          </button>
        </div>

        {/* 1. BOLLYWOOD MASHUPS */}
        {activeSection === 'mashups' && (
          <>
            <input
              type="text"
              className="murk-search-input"
              placeholder={`Filter ${BOLLYWOOD_MASHUPS.length} Bollywood songs & mashups (e.g. Arijit, KK, Aashiqui, Apna Bana Le)...`}
              value={mashupFilterText}
              onChange={(e) => setMashupFilterText(e.target.value)}
            />
            <div className="music-pill-bar">
              {MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`music-filter-pill ${moodFilter === m ? 'is-active' : ''}`}
                  onClick={() => setMoodFilter(m)}
                >
                  {m}
                </button>
              ))}
              <button
                type="button"
                className="music-primary-btn"
                style={{ marginLeft: 'auto' }}
                onClick={() => pondAudio.setQueue(visibleMashups, 0, `${moodFilter} Mix`, true)}
              >
                ▶ Play All ({visibleMashups.length})
              </button>
            </div>
            <div className="music-track-list">
              {visibleMashups.map((t) => renderTrackRow(t, visibleMashups, `${moodFilter} Mix`))}
            </div>
          </>
        )}

        {/* 1B. OLD 90S BOLLYWOOD SONGS & MASHUPS */}
        {activeSection === '90s' && (
          <>
            <input
              type="text"
              className="murk-search-input"
              placeholder={`Filter ${BOLLYWOOD_90S.length} 90s Bollywood songs & mashups (Kumar Sanu, Alka, Udit, DDLJ, 90s Mashup)...`}
              value={ninetiesFilterText}
              onChange={(e) => setNinetiesFilterText(e.target.value)}
            />
            <div className="music-pill-bar">
              {MOODS_90S.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`music-filter-pill ${ninetiesMoodFilter === m ? 'is-active' : ''}`}
                  onClick={() => setNinetiesMoodFilter(m)}
                >
                  {m}
                </button>
              ))}
              <button
                type="button"
                className="music-primary-btn"
                style={{ marginLeft: 'auto' }}
                onClick={() => pondAudio.setQueue(visible90s, 0, `90s ${ninetiesMoodFilter}`, true)}
              >
                ▶ Play All ({visible90s.length})
              </button>
            </div>
            <div className="music-track-list">
              {visible90s.map((t) => renderTrackRow(t, visible90s, `90s ${ninetiesMoodFilter}`))}
            </div>
          </>
        )}

        {/* 2. PLAYLISTS */}
        {activeSection === 'playlists' && (
          <>
            <div className="music-pill-bar" style={{ justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, color: 'rgba(239,243,236,0.72)' }}>
                {playlists.length} playlists · saved locally
              </span>
              <button
                type="button"
                className="music-primary-btn"
                onClick={() => onSelectSection('create')}
              >
                + Create Playlist
              </button>
            </div>

            <div className="music-playlist-grid">
              {playlists.map((pl) => {
                const tracks = pl.trackIds.map(getTrackById).filter(Boolean);
                const isExpanded = expandedPlaylistId === pl.id;
                const isCurrentQueue = audioState.queueName === pl.name;

                return (
                  <div key={pl.id} className={`music-playlist-card ${isCurrentQueue ? 'is-active' : ''}`}>
                    <div className="music-playlist-top">
                      <div>
                        <div className="music-playlist-vibe">{pl.vibe}</div>
                        <div className="music-playlist-name">{pl.name}</div>
                        <div className="music-playlist-count">{tracks.length} tracks</div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="music-primary-btn"
                          onClick={() =>
                            tracks.length > 0 && pondAudio.setQueue(tracks, 0, pl.name, true)
                          }
                        >
                          ▶ Play
                        </button>
                        <button
                          type="button"
                          className="music-mini-btn"
                          onClick={() => setExpandedPlaylistId(isExpanded ? null : pl.id)}
                          title="View tracks"
                        >
                          {isExpanded ? '▲' : '▼'}
                        </button>
                        {!pl.builtin && (
                          <button
                            type="button"
                            className="music-mini-btn"
                            onClick={() => onDeletePlaylist(pl.id)}
                            title="Delete playlist"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="music-track-list" style={{ marginTop: 12 }}>
                        {tracks.length === 0 ? (
                          <div style={{ fontSize: 12, opacity: 0.65 }}>
                            No tracks yet — click + on any mashup to add it here.
                          </div>
                        ) : (
                          tracks.map((t) =>
                            renderTrackRow(
                              t,
                              tracks,
                              pl.name,
                              <button
                                type="button"
                                className="music-mini-btn"
                                onClick={() => onRemoveFromPlaylist(pl.id, t.id)}
                                title="Remove from playlist"
                              >
                                −
                              </button>
                            )
                          )
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* 3. CREATE PLAYLIST STUDIO */}
        {activeSection === 'create' && (
          <form onSubmit={handleCreateSubmit} className="music-create-form">
            <div className="music-form-row">
              <label className="music-label">
                Playlist name
                <input
                  type="text"
                  className="murk-search-input"
                  style={{ marginTop: 6 }}
                  placeholder="e.g. Late Night Monsoon Drive"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                />
              </label>
            </div>

            <div className="music-form-row">
              <div className="music-label">Mood / Vibe</div>
              <div className="music-pill-bar" style={{ marginTop: 6 }}>
                {VIBES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={`music-filter-pill ${newVibe === v ? 'is-active' : ''}`}
                    onClick={() => setNewVibe(v)}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="music-form-row">
              <div className="music-label">
                Choose tracks ({selectedIds.length} selected)
              </div>
              <div className="music-checklist">
                {[...customTracks, ...BOLLYWOOD_MASHUPS, ...BOLLYWOOD_90S, ...AMBIENT_TRACKS].map((t) => {
                  const checked = selectedIds.includes(t.id);
                  return (
                    <label key={t.id} className={`music-check-item ${checked ? 'is-checked' : ''}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelectTrack(t.id)}
                      />
                      <span>{t.title}</span>
                      <span className="music-mood-pill">{t.mood}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button
                type="button"
                className="murk-modal-close"
                onClick={() => onSelectSection('playlists')}
              >
                cancel
              </button>
              <button type="submit" className="music-primary-btn">
                Save & Play Playlist
              </button>
            </div>
          </form>
        )}

        {/* 4. LIBRARY & UPLOADS */}
        {activeSection === 'library' && (
          <>
            <div className="music-pill-bar" style={{ justifyContent: 'space-between' }}>
              <input
                ref={uploadInputRef}
                type="file"
                accept="audio/*"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => {
                  const added = pondAudio.addCustomFiles(e.target.files);
                  if (added.length > 0) {
                    onUploadTracks(added);
                    pondAudio.playTrack(added[0], added, 'My Uploads');
                  }
                  e.target.value = '';
                }}
              />
              <span style={{ fontSize: 12, color: 'rgba(239,243,236,0.75)' }}>
                Upload your own MP3s or play liked tracks & pond ambience
              </span>
              <button
                type="button"
                className="music-primary-btn"
                onClick={() => uploadInputRef.current?.click()}
              >
                + Upload MP3s
              </button>
            </div>

            {customTracks.length > 0 && (
              <>
                <div className="music-section-heading">Uploaded Songs ({customTracks.length})</div>
                <div className="music-track-list">
                  {customTracks.map((t) => renderTrackRow(t, customTracks, 'My Uploads'))}
                </div>
              </>
            )}

            <div className="music-section-heading">Liked Songs ({likedTracks.length})</div>
            {likedTracks.length === 0 ? (
              <p style={{ fontSize: 12.5, opacity: 0.7, marginTop: 6 }}>
                Tap ♡ next to any mashup to save it to your liked songs.
              </p>
            ) : (
              <div className="music-track-list">
                {likedTracks.map((t) => renderTrackRow(t, likedTracks, 'Liked Songs'))}
              </div>
            )}

            <div className="music-section-heading">Pond Ambience</div>
            <div className="music-track-list">
              {AMBIENT_TRACKS.map((t) => renderTrackRow(t, AMBIENT_TRACKS, 'Pond Ambience'))}
            </div>
          </>
        )}

        {/* 5. ABOUT */}
        {activeSection === 'about' && (
          <div className="murk-specimen-grid">
            <div className="murk-specimen-item">
              <div className="murk-specimen-tag">Music Pond</div>
              <div className="murk-specimen-name">PLAYLIST</div>
              <div className="murk-specimen-desc">
                A living jade pond music player combining Bollywood mashup mixes, custom playlists, WebGL ripples, and 5 swimming koi fish.
              </div>
            </div>
            <div className="murk-specimen-item">
              <div className="murk-specimen-tag">Controls</div>
              <div className="murk-specimen-name">Play & Interact</div>
              <div className="murk-specimen-desc">
                Feed the koi with your worm cursor, double-click to make them leap, press Del/Backspace to pop bubbles, and create your own mashup playlists.
              </div>
            </div>
          </div>
        )}

        {/* 6. CONTACT */}
        {activeSection === 'contact' && (
          <div className="murk-specimen-grid">
            <div className="murk-specimen-item">
              <div className="murk-specimen-tag">Requests</div>
              <div className="murk-specimen-name">hello@playlist.pond</div>
              <div className="murk-specimen-desc">
                Suggest Bollywood mashups, late-night lofi sets, or custom pond themes.
              </div>
            </div>
            <div className="murk-specimen-item">
              <div className="murk-specimen-tag">GitHub</div>
              <div className="murk-specimen-name">PiyushVasaikar/Playlist</div>
              <div className="murk-specimen-desc">
                Built with React, Vite, WebGL shaders, Web Audio API, and Streamlit.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
