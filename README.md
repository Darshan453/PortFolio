# Darshan K — CS Major Portfolio

A dark, luxury, sports-themed portfolio for a Computer Science major. The look is black with champagne gold and ivory, wide display type with serif italics, and a stadium HUD frame. Every section speaks sports: projects are matches, skills are a tactics board, the career timeline is a running track.

**Stack:** Vite · Three.js (custom GLSL particles) · GSAP (ScrollTrigger, SplitText) · anime.js v5 · Lenis smooth scroll · Web Audio (synthesised sound, no audio files)

## Run it

```bash
npm install
npm run dev       # local dev server → http://localhost:5173
npm run build     # production build → dist/
npm run preview   # preview the production build
```

## What's inside

| Section | Idea | Tech |
| --- | --- | --- |
| Loader | A top-down stadium HUD. The stands fill seat by seat, floodlights switch on, a ball runs the track and the seat counter climbs to 42,180. Then the visitor chooses **Enter the stadium** (with sound) or **enter muted**. A whistle blows, a football flies in and a web of cracks races across the glass. The glass then shatters in **real 3D**: thick shards carrying the stadium image tumble toward the camera, catching the light on their edges, with glass dust bursting out. | SVG, GSAP, anime.js, Three.js (`src/shatter.js`), Web Audio |
| Sound | Whistle, kick, glass shatter, crowd roar and soft UI ticks, all synthesised. A toggle with EQ bars sits in the nav. | Web Audio API |
| 3D background | 18k gold GPU particles morph **ball → running track → `</>` → DNA helix → ball** as you scroll; the cursor pushes them away | Three.js ShaderMaterial |
| Hero | A targeting reticle locks onto the 3D ball, with live SPIN / VEL / TRK readouts and an aim marker that follows the cursor. A player-profile card shows a 92 OVR rating, skill bars and recent form. The full-width name rises in; on scroll it breaks apart while the HUD powers down. | SplitText, anime.js, GSAP quickTo, ScrollTrigger |

