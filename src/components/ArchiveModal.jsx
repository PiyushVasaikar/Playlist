import { useState } from 'react';

const ARCHIVE_DATA = {
  shallows: {
    title: 'shallows',
    subtitle: 'Things that drift in the top four inches of sunlit jade.',
    items: [
      { tag: 'Botanical', name: 'Nymphaea alba', desc: 'Waxed green pad with a shallow V-notch and pink lotus crown.' },
      { tag: 'Surface', name: 'Lemna minor', desc: 'Floating duckweed rafts that part gently around submerged typography.' },
      { tag: 'Insecta', name: 'Gerris lacustris', desc: 'Pond skater poised on surface tension, darting in silent bursts.' },
    ],
  },
  sunk: {
    title: 'sunk',
    subtitle: 'Silt-bound fragments resting beneath the caustic net.',
    items: [
      { tag: 'Mineral', name: 'River Slate #04', desc: 'Smooth jade-stained basalt washed round over forty winters.' },
      { tag: 'Fauna', name: 'Carassius auratus', desc: 'Mottled copper koi patrolling the shadows beneath the lilypads.' },
      { tag: 'Light', name: 'Refracted Caustics', desc: 'Interlocking sun-webs bent by real-time 2D surface ripples.' },
    ],
  },
  specimens: {
    title: 'specimens',
    subtitle: 'Catalogued pond oddities collected between rainstorms.',
    items: [
      { tag: 'Annelida', name: 'Lumbricus cursor', desc: 'Pink segmented earthworm leaving delicate concentric wakes.' },
      { tag: 'Gas', name: 'Marsh Bubbles', desc: 'Slow-rising pockets rafting against floating serif contours.' },
      { tag: 'Flora', name: 'Lotus Bud', desc: 'Half-closed pale rose bud resting beside the eastern reed bank.' },
    ],
  },
  'the jar': {
    title: 'the jar',
    subtitle: 'Sealed glass micro-ecosystems kept on the windowsill.',
    items: [
      { tag: 'Jar 01', name: 'North Bank Silt', desc: 'Collected 06:14 AM after light drizzle. Contains snails and duckweed.' },
      { tag: 'Jar 02', name: 'Lotus Dew', desc: 'Clear rain caught inside a curled petal before noon.' },
      { tag: 'Jar 03', name: 'Reed Bed Murk', desc: 'Dense green sediment alive with tiny spinning daphnia.' },
    ],
  },
  about: {
    title: 'about',
    subtitle: 'Notes on PLAYLIST & the shallow end.',
    items: [
      { tag: 'Archive', name: 'Quiet Ecology', desc: 'A living pond study built with WebGL shallow-water ripples, articulated spine physics, and procedural Web Audio.' },
      { tag: 'Controls', name: 'Playful Interactions', desc: 'Guide the fish with your worm cursor, double-click to make it leap, and press Del or Backspace to pop bubbles.' },
    ],
  },
  contact: {
    title: 'contact',
    subtitle: 'Send a bottle note down the stream.',
    items: [
      { tag: 'Post', name: 'hello@playlist.pond', desc: 'Field notes, frog sightings, and submerged curiosities welcome.' },
      { tag: 'Coordinates', name: '51.48° N · Reed Hollow', desc: 'Open daily from dawn mist until the last ripple settles.' },
    ],
  },
};

export default function ArchiveModal({ activeSection, isSearchOpen, onClose, onSelectSection, onHoverChange }) {
  const [query, setQuery] = useState('');

  if (!isSearchOpen && (!activeSection || activeSection === 'home')) {
    return null;
  }

  const allEntries = Object.entries(ARCHIVE_DATA).flatMap(([sec, data]) =>
    data.items.map((item) => ({ ...item, section: sec }))
  );

  const filtered = query.trim()
    ? allEntries.filter(
        (entry) =>
          entry.name.toLowerCase().includes(query.toLowerCase()) ||
          entry.desc.toLowerCase().includes(query.toLowerCase()) ||
          entry.tag.toLowerCase().includes(query.toLowerCase())
      )
    : allEntries;

  const sectionData = ARCHIVE_DATA[activeSection];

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
            <h2 className="murk-modal-title">{isSearchOpen ? 'search the pond' : sectionData?.title}</h2>
            <p style={{ marginTop: 6, fontSize: 12.5, color: 'rgba(239,243,236,0.72)' }}>
              {isSearchOpen
                ? 'Filter specimens, sunken relics, and field recordings.'
                : sectionData?.subtitle}
            </p>
          </div>
          <button type="button" className="murk-modal-close" onClick={onClose}>
            return to pond
          </button>
        </div>

        {isSearchOpen && (
          <input
            type="text"
            className="murk-search-input"
            placeholder="Search koi, lotus, duckweed, bubbles..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
        )}

        <div className="murk-specimen-grid">
          {(isSearchOpen ? filtered : sectionData?.items || []).map((item, idx) => (
            <div
              key={`${item.name}-${idx}`}
              className="murk-specimen-item"
              onClick={() => {
                if (isSearchOpen && item.section) {
                  onSelectSection(item.section);
                }
              }}
              style={{ cursor: isSearchOpen ? 'pointer' : 'default' }}
            >
              <div className="murk-specimen-tag">{item.tag}</div>
              <div className="murk-specimen-name">{item.name}</div>
              <div className="murk-specimen-desc">{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
