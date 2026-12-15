# PLAYLIST — the shallow end

An interactive jade-pond Bollywood music & mashup web experience built with React, Vite, WebGL shaders, and Web Audio — wrapped for one-click deployment on Streamlit.

## Screenshots

### Interactive Pond, 5 Koi Fish & Pond Radio (`home`)
![PLAYLIST Interactive Pond](screenshots/preview-home.png)

### Bollywood Mashups Browser (`mashups`)
![PLAYLIST Bollywood Mashups](screenshots/preview-mashups.png)

### Double-Click Koi Leap & Splash Ripples
![PLAYLIST Koi Leap Animation](screenshots/preview-leap.png)

---

## Features

- **182 Bollywood Songs, Mashups & 90s Classics** (`src/audio/bollywoodCatalog.js`, `src/audio/bollywood90sCatalog.js`, `src/audio/pondAudio.js`): Stream 124 Bollywood hits & mashups (*Ek Villain Mashup*, *Arijit Singh Mashup*, *Aashiqui 2 Mashup*, *Hasi Ban Gaye Mashup*, *KK × Emraan Hashmi Lofi*, *Apna Bana Le*, etc.) plus a dedicated **`90s`** section with **58 old 90s Bollywood classics & 90s DJ mashups** (Kumar Sanu, Alka Yagnik, Udit Narayan, *DDLJ*, *Kuch Kuch Hota Hai*, *Dil To Pagal Hai*, and 90s non-stop mixes), filterable by mood and instant text search.
- **Create & Manage Custom Playlists** (`src/components/MusicModal.jsx`, `src/App.jsx`): Build custom playlists under **`create`**, pick a vibe/mood, check tracks to include, save locally in `localStorage`, add/remove tracks with `+`, and queue entire playlists into **Pond radio**.
- **My Library & Local MP3 Upload** (`library`): Like mashups (`♥`), upload your own `.mp3` / `.m4a` / `.wav` songs (`♫`), or switch to ambient pond soundscapes (`Light rain`, `Morning frogs`, `Reed wind`, `Deep murk`).
- **WebGL Shallow-Water Physics & Caustics** (`src/pond/webglWater.js`): 2D wave-equation ripple heightfield with slow-motion propagation, sunlight specular flashing, chromatic refraction, and drifting cellular caustics.
- **5 Articulated 3D Koi Fish & Worm Cursor** (`src/pond/webglFish.js`, `src/pond/pondEntities.js`): 5 natural koi variants swimming with smooth spine kinematics, translucent rayed veil fins, worm-hunting strikes, parabolic 3D leaps on double-click, floating lilypads & lotus blossoms, and bubbles rafting against **`PLAYLIST`**.

## Interactive Controls

| Action | Effect |
| --- | --- |
| **Move mouse** | Guides the pink earthworm across the pond; koi fish hunt and swallow it |
| **Click** | Sends concentric ripples across the water surface |
| **Double-click** | Makes all 5 koi fish leap above the surface with splashes and droplets |
| **`Del` / `Backspace`** | Pops all floating surface bubbles |
| **Pond radio (`▶` / `<` `>` / `♫`)** | Plays the active playlist, skips tracks, loops, or uploads local MP3s |
| **Top Nav (`mashups`, `90s`, `playlists`, `create`, `library`)** | Browse mashups & 90s classics, play or create playlists, upload tracks, and search |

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
│   ├── preview-mashups.png
│   └── preview-leap.png
├── src/
│   ├── audio/
│   │   ├── bollywood90sCatalog.js
│   │   ├── bollywoodCatalog.js
│   │   └── pondAudio.js
│   ├── components/
│   │   ├── MusicModal.jsx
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
