import { useEffect, useRef } from 'react';
import { WebGLWaterSurface } from './webglWater';
import {
  buildMurkMask,
  createBubbles,
  createCausticTile,
  createDuckweed,
  createLilyPads,
  createPondBedTexture,
  drawCaustics,
  drawLilyPads,
  drawLilyPadShadows,
  drawMurkType,
  drawSurfaceParticles,
  KoiFish,
  updateLilyPads,
  updateSurfaceParticles,
  WormCursor,
} from './pondEntities';
import { pondAudio } from '../audio/pondAudio';

export default function PondCanvas({ isRainActive, isUiHovered }) {
  const glCanvasRef = useRef(null);
  const surfaceCanvasRef = useRef(null);
  const rainRef = useRef(isRainActive);
  const uiHoverRef = useRef(isUiHovered);

  useEffect(() => {
    rainRef.current = isRainActive;
  }, [isRainActive]);

  useEffect(() => {
    uiHoverRef.current = isUiHovered;
  }, [isUiHovered]);

  useEffect(() => {
    const glCanvas = glCanvasRef.current;
    const surfaceCanvas = surfaceCanvasRef.current;
    if (!glCanvas || !surfaceCanvas) return;

    const surfaceCtx = surfaceCanvas.getContext('2d');
    const underwaterCanvas = document.createElement('canvas');
    const underwaterCtx = underwaterCanvas.getContext('2d');

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const water = new WebGLWaterSurface(glCanvas, 320, 180);
    const causticTile = createCausticTile(256);

    let bedCanvas = createPondBedTexture(width, height);
    let murkMask = buildMurkMask(width, height);
    let lilyPads = createLilyPads(width, height);
    const fishes = [
      new KoiFish(width, height, {
        sizeScale: 1.0,
        colorVariant: 0,
        startXFrac: 0.43,
        startYFrac: 0.62,
        startAngle: -0.9,
        cruiseOffset: 1.4,
        cruiseSpeed: 1.0,
        phaseOffset: 0,
      }),
      new KoiFish(width, height, {
        sizeScale: 0.84,
        colorVariant: 1,
        startXFrac: 0.62,
        startYFrac: 0.34,
        startAngle: 2.3,
        cruiseOffset: 3.5,
        cruiseSpeed: 0.88,
        phaseOffset: 2.1,
      }),
      new KoiFish(width, height, {
        sizeScale: 0.76,
        colorVariant: 2,
        startXFrac: 0.30,
        startYFrac: 0.35,
        startAngle: 0.45,
        cruiseOffset: 5.2,
        cruiseSpeed: 1.12,
        phaseOffset: 4.2,
      }),
      new KoiFish(width, height, {
        sizeScale: 0.90,
        colorVariant: 3,
        startXFrac: 0.64,
        startYFrac: 0.65,
        startAngle: -2.4,
        cruiseOffset: 0.4,
        cruiseSpeed: 0.94,
        phaseOffset: 1.3,
      }),
      new KoiFish(width, height, {
        sizeScale: 0.70,
        colorVariant: 4,
        startXFrac: 0.36,
        startYFrac: 0.70,
        startAngle: -0.35,
        cruiseOffset: 2.6,
        cruiseSpeed: 1.18,
        phaseOffset: 3.1,
      }),
    ];
    const worm = new WormCursor(width * 0.62, height * 0.42);
    const duckweed = createDuckweed(width, height, 175);
    const bubbles = createBubbles(width, height, murkMask, 64);
    const splashes = [];

    const pointer = {
      x: width * 0.62,
      y: height * 0.42,
      active: false,
      idleTime: 0,
    };

    const emitRipple = (px, py, radius = 0.02, strength = 0.06) => {
      if (px < 0 || px > width || py < 0 || py > height) return;
      water.addDrop(px / width, py / height, radius, strength);
    };

    const spawnSplashVisuals = (sx, sy, intensity = 1) => {
      emitRipple(sx, sy, 0.042 * intensity, 0.24 * intensity);
      pondAudio.playSplash(intensity);

      // Expanding white foam rings
      for (let i = 0; i < 2; i++) {
        splashes.push({
          type: 'ring',
          x: sx,
          y: sy,
          r0: 8 + i * 8,
          rMax: (46 + i * 24) * intensity,
          age: 0,
          life: 0.55 + i * 0.18,
        });
      }
      // Flying water droplets
      const dropCount = Math.round(14 * intensity);
      for (let i = 0; i < dropCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = (35 + Math.random() * 95) * intensity;
        splashes.push({
          type: 'drop',
          x: sx,
          y: sy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 45 * intensity,
          r: 1.3 + Math.random() * 2.1,
          age: 0,
          life: 0.38 + Math.random() * 0.24,
        });
      }
    };

    const popAllBubbles = () => {
      if (bubbles.length === 0) return;
      pondAudio.playBubblePop();
      for (const b of bubbles) {
        emitRipple(b.x, b.y, 0.014, 0.045);
        splashes.push({
          type: 'ring',
          x: b.x,
          y: b.y,
          r0: b.r,
          rMax: b.r + 14,
          age: 0,
          life: 0.28,
        });
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2 + Math.random() * 0.8;
          splashes.push({
            type: 'drop',
            x: b.x,
            y: b.y,
            vx: Math.cos(a) * 32,
            vy: Math.sin(a) * 32 - 12,
            r: 1.1,
            age: 0,
            life: 0.22,
          });
        }
      }
      bubbles.length = 0;
    };

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Keep underwater canvas crisp yet fast for WebGL texImage2D
      const uwScale = Math.min(dpr, 1.25);
      underwaterCanvas.width = Math.max(1, Math.round(width * uwScale));
      underwaterCanvas.height = Math.max(1, Math.round(height * uwScale));
      underwaterCtx.setTransform(uwScale, 0, 0, uwScale, 0, 0);

      glCanvas.width = Math.max(1, Math.round(width * uwScale));
      glCanvas.height = Math.max(1, Math.round(height * uwScale));

      surfaceCanvas.width = Math.max(1, Math.round(width * dpr));
      surfaceCanvas.height = Math.max(1, Math.round(height * dpr));
      surfaceCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      bedCanvas = createPondBedTexture(width, height);
      murkMask = buildMurkMask(width, height);
      lilyPads = createLilyPads(width, height);
      fishes.forEach((f) => f.resize(width, height));
    };

    handleResize();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        murkMask = buildMurkMask(width, height);
      });
    }

    const onPointerMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pointer.idleTime = 0;
    };

    const onPointerDown = (e) => {
      if (e.target.closest('.interactive-ui')) return;
      emitRipple(e.clientX, e.clientY, 0.032, 0.11);
    };

    const onDoubleClick = (e) => {
      if (e.target.closest('.interactive-ui')) return;
      fishes.forEach((f, idx) => {
        if (idx === 0) {
          f.triggerLeap(spawnSplashVisuals);
        } else {
          setTimeout(() => f.triggerLeap(spawnSplashVisuals), idx * 140);
        }
      });
    };

    const onKeyDown = (e) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
          return;
        }
        e.preventDefault();
        popAllBubbles();
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('dblclick', onDoubleClick);
    window.addEventListener('keydown', onKeyDown);

    // Seed gentle initial ripples so pond is alive from frame 1
    emitRipple(width * 0.45, height * 0.48, 0.035, 0.08);
    emitRipple(width * 0.65, height * 0.56, 0.03, 0.06);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let rainAccum = 0;

    const frame = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;
      pointer.idleTime += dt;

      // Calm, uncrowded ambient pond drops so the fish stays clearly visible
      rainAccum += dt * (rainRef.current ? 2.4 : 0.40);
      while (rainAccum >= 1) {
        rainAccum -= 1;
        emitRipple(
          width * (0.08 + Math.random() * 0.84),
          height * (0.10 + Math.random() * 0.80),
          0.022,
          rainRef.current ? 0.055 : 0.032
        );
      }

      // Update entities
      worm.update(dt, pointer.x, pointer.y, pointer.active && !uiHoverRef.current, emitRipple);
      for (const f of fishes) {
        f.update(dt, pointer, worm, emitRipple, spawnSplashVisuals, fishes);
      }
      updateLilyPads(lilyPads, fishes, elapsed);
      updateSurfaceParticles(
        dt,
        width,
        height,
        murkMask,
        fishes,
        worm,
        duckweed,
        bubbles,
        splashes
      );

      // Step WebGL wave heightfield with clean dissipation so waves stay crisp and un-cluttered
      water.step(0.976);

      // 1. Render Underwater Layer (Bed + Caustics + Lilypad Shadows + Submerged Fish)
      underwaterCtx.clearRect(0, 0, width, height);
      underwaterCtx.drawImage(bedCanvas, 0, 0, width, height);
      drawCaustics(underwaterCtx, causticTile, width, height, elapsed);
      for (const f of fishes) f.drawShadow(underwaterCtx);
      drawLilyPadShadows(underwaterCtx, lilyPads);

      for (const f of fishes) {
        const isAirborne = (f.isLeaping || f.feedStrikeTimer > 0) && f.leapHeight > 0.14;
        if (!isAirborne) {
          f.drawBody(underwaterCtx, false, elapsed);
        }
      }

      // 2. Composite Underwater Layer through WebGL Refraction + Specular Surface
      if (water.supported) {
        water.render(underwaterCanvas, elapsed);
      }

      // 3. Render Surface Layer (Floating `murk` type, Rafting Bubbles, Duckweed, Lilypads, Airborne Fish, Worm)
      surfaceCtx.clearRect(0, 0, width, height);

      if (!water.supported) {
        surfaceCtx.drawImage(underwaterCanvas, 0, 0, width, height);
      }

      drawMurkType(surfaceCtx, murkMask, elapsed);
      drawSurfaceParticles(surfaceCtx, duckweed, bubbles, splashes);
      drawLilyPads(surfaceCtx, lilyPads, elapsed);

      for (const f of fishes) {
        const isAirborne = (f.isLeaping || f.feedStrikeTimer > 0) && f.leapHeight > 0.14;
        if (isAirborne) {
          f.drawBody(surfaceCtx, true, elapsed);
        }
      }

      if (!uiHoverRef.current) {
        worm.draw(surfaceCtx);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('dblclick', onDoubleClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <>
      <canvas ref={glCanvasRef} className="pond-layer" aria-hidden="true" />
      <canvas ref={surfaceCanvasRef} className="pond-layer" aria-hidden="true" />
    </>
  );
}
