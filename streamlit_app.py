import base64
from pathlib import Path
import re
import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(
    page_title="PLAYLIST — the shallow end",
    page_icon="🐟",
    layout="wide",
    initial_sidebar_state="collapsed",
)

# Make Streamlit host page full-bleed with zero margins, headers, or scrollbars
st.markdown(
    """
    <style>
      html, body, [data-testid="stAppViewContainer"], [data-testid="stApp"], .main {
        margin: 0 !important;
        padding: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        overflow: hidden !important;
        background: #10251c !important;
      }
      header[data-testid="stHeader"],
      [data-testid="stToolbar"],
      [data-testid="stDecoration"],
      [data-testid="stStatusWidget"],
      #MainMenu,
      footer {
        display: none !important;
      }
      .block-container,
      [data-testid="stMainBlockContainer"] {
        padding: 0 !important;
        margin: 0 !important;
        max-width: 100vw !important;
        width: 100vw !important;
        height: 100vh !important;
      }
      [data-testid="stElementContainer"],
      [data-testid="stCustomComponentV1"],
      iframe {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        border: none !important;
        margin: 0 !important;
        padding: 0 !important;
        display: block !important;
      }
    </style>
    """,
    unsafe_allow_html=True,
)


@st.cache_data(show_spinner=False)
def load_inlined_app(cache_key: float) -> str:
    dist_dir = Path(__file__).parent / "dist"
    index_path = dist_dir / "index.html"
    if not index_path.exists():
        return (
            "<div style='color:#eff3ec;font-family:sans-serif;padding:2rem;'>"
            "Build missing: run <code>npm run build</code> inside the project first."
            "</div>"
        )

    html = index_path.read_text(encoding="utf-8")

    # Inline stylesheet assets
    def replace_css(match: re.Match) -> str:
        href = match.group(1).lstrip("/")
        css_file = dist_dir / href
        if css_file.exists():
            return f"<style>{css_file.read_text(encoding='utf-8')}</style>"
        return match.group(0)

    html = re.sub(
        r'<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>',
        replace_css,
        html,
    )

    # Inline local Bollywood Mashup MP3 as a data URI for iframe playback
    mp3_file = dist_dir / "audio" / "bollywood-mashup.mp3"
    audio_bootstrap = ""
    if mp3_file.exists():
        b64 = base64.b64encode(mp3_file.read_bytes()).decode("ascii")
        audio_bootstrap = (
            f"<script>window.__MURK_BOLLYWOOD_AUDIO__='data:audio/mpeg;base64,{b64}';</script>"
        )

    # Inline module script assets (escape closing script tags safely)
    def replace_js(match: re.Match) -> str:
        src = match.group(1).lstrip("/")
        js_file = dist_dir / src
        if js_file.exists():
            js_code = js_file.read_text(encoding="utf-8").replace("</script>", "<\\/script>")
            return f"{audio_bootstrap}<script type=\"module\">{js_code}</script>"
        return match.group(0)

    html = re.sub(
        r'<script[^>]+type="module"[^>]+src="([^"]+)"[^>]*></script>',
        replace_js,
        html,
    )

    return html


_dist_index = Path(__file__).parent / "dist" / "index.html"
_cache_key = _dist_index.stat().st_mtime if _dist_index.exists() else 0.0
components.html(load_inlined_app(_cache_key), height=900, scrolling=False)
