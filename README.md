# PLAYLIST — the shallow end

An interactive jade-pond web experience built with React, Vite, WebGL shaders, and Web Audio — wrapped for one-click deployment on Streamlit.

## Screenshots

### Interactive Pond & Koi School (`home`)
![PLAYLIST Interactive Pond](screenshots/preview-home.png)

### Double-Click Koi Leap & Splash Ripples
![PLAYLIST Koi Leap Animation](screenshots/preview-leap.png)

### Glassmorphic Archive View (`specimens`)
![PLAYLIST Specimens Archive](screenshots/preview-specimens.png)

---

## Features

- **WebGL Shallow-Water Physics & Caustics** (`src/pond/webglWater.js`): 2D wave-equation ripple heightfield with slow-motion propagation, sunlight specular flashing, chromatic refraction, and drifting cellular caustics.
- **5 Articulated 3D Koi Fish** (`src/pond/webglFish.js`, `src/pond/pondEntities.js`): Smooth spine-kinematic swimming with 5 natural koi color variants, procedural scale sheen, translucent rayed veil fins, peer separation, worm-hunting strikes, and parabolic 3D leaps on double-click.
- **Segmented Earthworm Cursor & Surface Ecology**: Trailing 13-segment pink earthworm cursor emitting wake ripples, floating V-notched lilypads with pink lotus blossoms, drifting duckweed clusters, and glistening surface bubbles that raft along the floating **`PLAYLIST`** typography.
- **Pond Radio** (`src/components/PondRadio.jsx`, `src/audio/pondAudio.js`): Translucent glassmorphic player featuring **Bollywood Mashup** MP3 playback, **Bollywood Hits Mix**, procedural Web Audio nature soundscapes (`Light rain`, `Morning frogs`, `Reed wind`, `Deep murk`), loop toggle, and a custom local MP3 loader (`♫`).
- **Editorial Navigation & Archive** (`src/App.jsx`, `src/components/ArchiveModal.jsx`): Interactive overlays for `shallows`, `sunk`, `specimens`, `the jar`, `about`, `contact`, and live search.

## Interactive Controls

| Action | Effect |
| --- | --- |
| **Move mouse** | Guides the pink earthworm across the pond; koi fish hunt and swallow it |
| **Click** | Sends concentric ripples across the water surface |
| **Double-click** | Makes the koi fish leap above the surface with splashes and droplets |
| **`Del` / `Backspace`** | Pops all floating surface bubbles |
| **Pond radio (`▶` / `<` `>` / `♫`)** | Plays **Bollywood Mashup**, switches tracks, loops, or loads a local audio file |

## Run Locally

### Option 1: Vite Dev Server
```bash
npm install
npm run dev
```
Open `http://localhost:5173`.

### Option 2: Streamlit
```bash
npm install
npm run build
pip install -r requirements.txt
python -m streamlit run streamlit_app.py
```
Open `http://localhost:8501`.

## Deploy to Streamlit Community Cloud

1. Push this repository (including the built `dist/` folder) to GitHub (`PiyushVasaikar/Playlist`).
2. Open [share.streamlit.io](https://share.streamlit.io) -> **Create app**.
3. Set **Repository** to `PiyushVasaikar/Playlist`, **Branch** to `main`, and **Main file path** to `streamlit_app.py`.
4. Click **Deploy!**.

## Project Structure

```text
Playlist/
├── public/audio/bollywood-mashup.mp3
├── screenshots/
│   ├── preview-home.png
│   ├── preview-leap.png
│   └── preview-specimens.png
├── src/
│   ├── audio/pondAudio.js
│   ├── components/
│   │   ├── ArchiveModal.jsx
│   │   └── PondRadio.jsx
│   ├── pond/
│   │   ├── PondCanvas.jsx
│   │   ├── pondEntities.js
│   │   ├── webglFish.js
│   │   └── webglWater.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── dist/
├── streamlit_app.py
├── requirements.txt
└── package.json
```
