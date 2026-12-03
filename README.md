# demon-slayer-fx

An interactive character archive inspired by *Demon Slayer (Kimetsu no Yaiba)*, built with React, Vite, Tailwind CSS, GSAP, and custom HTML5 Canvas 2D particle engines.

**Live Demo:** [behzad1408.github.io/demon-slayer-fx](https://behzad1408.github.io/demon-slayer-fx/)

## Overview

Instead of relying on heavy video backgrounds or WebGL shaders, each character in the archive runs on a dedicated 2D Canvas effect tailored to their fighting style. Characters are organized into two acts—**Act I (Demon Slayer Corps)** and **Act II (Demons)**—connected by a full-screen transition sequence and a Z-axis depth corridor.

## Characters & Canvas Engines

**Act I · Demon Slayer Corps**
- **Tanjiro Kamado** — Ukiyo-e style painted water waves that ignite into smoked Hinokami Kagura flames with steam puffs and gravity-driven water droplets.
- **Nezuko Kamado** — Floating crimson blood drops that detonate into Bakketsu shock rings and rising flares.
- **Zenitsu Agatsuma** — Procedural multi-branch lightning bolts with subtle screen flashes.
- **Inosuke Hashibira** — Quadratic wind-slash arcs with dual-fang cross strikes on interaction.
- **Giyu Tomioka** — Falling water drops triggering concentric perspective ripples (*Dead Calm*).
- **Kyojuro Rengoku** — Rising flame ribbons and expanding heat waves (*Ninth Form: Purgatory*).

**Act II · Demons**
- **Akaza** — Rotating 12-pointed snowflake Compass Needle array in floor perspective, vertical aura pillars, and *Air Type* shockwaves.

## Key Features

- **Direct Act Switching:** Jump between Act I and Act II from the header switcher at any time, preserving the last viewed character in each act.
- **Interactive Artifact Hotspots:** Inspect character weapons and lore directly on the stage, with a subtle camera zoom and HUD takeover panel.
- **Performance-First Canvas:** Uses offscreen sprite pre-rendering, capped particle pools, DPR clamping, visibility-state pausing, and zero `shadowBlur` calls to maintain 60fps.
- **Responsive & Accessible:** Supports mouse parallax, keyboard navigation (`Arrow` keys and `Esc`), touch swipe on mobile, and `prefers-reduced-motion`.

## Tech Stack

- React 19 & Vite
- Tailwind CSS
- GSAP
- HTML5 Canvas 2D
- GitHub Actions (automated build and deployment to GitHub Pages)

## Running Locally

```bash
git clone https://github.com/Behzad1408/demon-slayer-fx.git
cd demon-slayer-fx
npm install
npm run dev
```

To create a production build:

```bash
npm run build
npm run preview
```

## Disclaimer

This is a non-commercial fan project built for front-end and animation experimentation. All character names and references belong to Koyoharu Gotouge / Shueisha / ufotable.