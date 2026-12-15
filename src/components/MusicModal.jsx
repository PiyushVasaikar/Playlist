import { useEffect, useRef, useState } from 'react';
import {
  AMBIENT_TRACKS,
  BOLLYWOOD_90S,
  BOLLYWOOD_MASHUPS,
  MARATHI_TRACKS,
  POND_TRACKS,
  pondAudio,
} from '../audio/pondAudio';

const MOODS = ['All', 'Latest', 'Mashup', 'Shreya Ghoshal', 'Arijit', 'Lofi', 'OG Hits'];
const MOODS_90S = ['All', '90s Mashup', 'Shah Rukh Khan', 'Salman Khan', 'Akshay Kumar'];
const MOODS_MARATHI = ['All', 'Sanju Rathod', 'Marathi Mashup', 'Marathi Hits'];
const VIBES = ['Latest Mix', 'Shreya Special', 'OG 90s Khans', 'Marathi Vibes', 'Midnight Lofi', 'Rainy Romantic'];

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
  const [marathiFilterText, setMarathiFilterText] = useState('');
  const [marathiMoodFilter, setMarathiMoodFilter] = useState('All');
  const [audioState, setAudioState] = useState(() => pondAudio.getState());
  const [expandedPlaylistId, setExpandedPlaylistId] = useState(null);
  const [newName, setNewName] = useState('');
  const [newVibe, setNewVibe] = useState(VIBES[0]);
  const [selectedIds, setSelectedIds] = useState(['ek-villain-mashup', 'bolly-arijit-singh-mashup']);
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
            placeholder="Search Dhurandhar, Shreya Ghoshal, SRK, Salman, Akshay, Sanju Rathod..."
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

  const renderTrackBrowser = ({
    tracks,
    moods,
    activeMood,
    onMoodChange,
    filterText,
    onFilterChange,
    placeholder,
    queueLabel,
  }) => {
    const visible = filterTracks(tracks, activeMood, filterText);
    return (
      <>
        <input
          type="text"
          className="murk-search-input"
          placeholder={placeholder}
          value={filterText}
          onChange={(e) => onFilterChange(e.target.value)}
        />
        <div className="music-pill-bar">
          {moods.map((m) => (
            <button
              key={m}
              type="button"
              className={`music-filter-pill ${activeMood === m ? 'is-active' : ''}`}
              onClick={() => onMoodChange(m)}
            >
              {m}
            </button>
          ))}
          <button
            type="button"
            className="music-primary-btn"
            style={{ marginLeft: 'auto' }}
            onClick={() => pondAudio.setQueue(visible, 0, queueLabel, true)}
          >
            ▶ Play All ({visible.length})
          </button>
        </div>
        <div className="music-track-list">
          {visible.map((t) => renderTrackRow(t, visible, queueLabel))}
        </div>
      </>
    );
  };

  const likedTracks = allTracks.filter((t) => likedIds.includes(t.id));

  const sectionTitles = {
    create: 'create playlist',
    '90s': '90s · srk, salman & akshay',
    marathi: 'marathi songs & mashups',
  };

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
              {sectionTitles[activeSection] || activeSection}
            </h2>
            <p className="music-modal-sub">
              {activeSection === 'mashups' && 'Latest Bollywood hits (Dhurandhar, Saiyaara, Stree 2), Shreya Ghoshal mashups & OG mixes.'}
              {activeSection === '90s' && 'Iconic OG classics of Shah Rukh Khan, Salman Khan, Akshay Kumar & 90s mashups.'}
              {activeSection === 'marathi' && 'Dedicated Marathi collection — Sanju Rathod hits, Marathi DJ mashups & chartbusters.'}
              {activeSection === 'playlists' && 'Play curated mixes or open and customize your own playlists.'}
              {activeSection === 'create' && 'Pick a name, choose your mood, and bundle your favorite songs & mashups.'}
              {activeSection === 'library' && 'Your liked songs, uploaded MP3s, and nature soundscapes.'}
            </p>
          </div>
          <button type="button" className="murk-modal-close" onClick={onClose}>
            return to pond
          </button>
        </div>

        {/* 1. BOLLYWOOD MASHUPS & LATEST */}
        {activeSection === 'mashups' &&
          renderTrackBrowser({
            tracks: BOLLYWOOD_MASHUPS,
            moods: MOODS,
            activeMood: moodFilter,
            onMoodChange: setMoodFilter,
            filterText: mashupFilterText,
            onFilterChange: setMashupFilterText,
            placeholder: `Filter ${BOLLYWOOD_MASHUPS.length} Bollywood hits & mashups (Dhurandhar, Saiyaara, Shreya Ghoshal, Arijit)...`,
            queueLabel: `${moodFilter} Mix`,
          })}

        {/* 1B. OG 90S — SRK, SALMAN KHAN, AKSHAY KUMAR & 90S MASHUPS */}
        {activeSection === '90s' &&
          renderTrackBrowser({
            tracks: BOLLYWOOD_90S,
            moods: MOODS_90S,
            activeMood: ninetiesMoodFilter,
            onMoodChange: setNinetiesMoodFilter,
            filterText: ninetiesFilterText,
            onFilterChange: setNinetiesFilterText,
            placeholder: `Filter ${BOLLYWOOD_90S.length} OG hits (DDLJ, Kuch Kuch Hota Hai, Dabangg, Mohra, 90s Mashup)...`,
            queueLabel: `90s ${ninetiesMoodFilter}`,
          })}

        {/* 1C. MARATHI SONGS & MASHUPS */}
        {activeSection === 'marathi' &&
          renderTrackBrowser({
            tracks: MARATHI_TRACKS,
            moods: MOODS_MARATHI,
            activeMood: marathiMoodFilter,
            onMoodChange: setMarathiMoodFilter,
            filterText: marathiFilterText,
            onFilterChange: setMarathiFilterText,
            placeholder: `Filter ${MARATHI_TRACKS.length} Marathi songs & mashups (Sanju Rathod, Gulabi Sadi, Chandra, Zingaat)...`,
            queueLabel: `Marathi ${marathiMoodFilter}`,
          })}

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
                {[...customTracks, ...BOLLYWOOD_MASHUPS, ...BOLLYWOOD_90S, ...MARATHI_TRACKS, ...AMBIENT_TRACKS].map((t) => {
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
      </div>
    </div>
  );
}
