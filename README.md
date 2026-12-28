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

## Make it yours

**All text is in [`src/data.js`](src/data.js):** name, degree, college, email, socials, manifesto, stats, scoreboard, skills, projects and timeline. Edit that one file and the whole site updates.

| Want to change…           | Where                                              |
| ------------------------- | -------------------------------------------------- |
| Manifesto statements      | `manifesto` in `src/data.js` (`*words*` turn gold serif) |
| Kit colours (Home / Away) | `--gold` / `--platinum` in `src/style.css`, and `COLORS` in `src/main.js` |
| Fonts                     | `--f-wide`, `--f-serif`, `--f-body`, `--f-mono` in `src/style.css` |
| Loader (stadium + glass)  | `src/preloader.js`                                 |
| Sounds                    | `src/sound.js`                                     |
| 3D shapes / particle count| `src/scene.js`                                     |
| Where the 3D shape sits per section | `sceneStates` in `src/main.js`           |

## What's inside

| Section | Idea | Tech |
| --- | --- | --- |
| Loader | A top-down stadium HUD. The stands fill seat by seat, floodlights switch on, a ball runs the track and the seat counter climbs to 42,180. Then the visitor chooses **Enter the stadium** (with sound) or **enter muted**. A whistle blows, a football flies in and a web of cracks races across the glass. The glass then shatters in **real 3D**: thick shards carrying the stadium image tumble toward the camera, catching the light on their edges, with glass dust bursting out. | SVG, GSAP, anime.js, Three.js (`src/shatter.js`), Web Audio |
| Sound | Whistle, kick, glass shatter, crowd roar and soft UI ticks, all synthesised. A toggle with EQ bars sits in the nav. | Web Audio API |
| HUD frame | Live scroll readout, a progress rail, a section index (`02 / 08 MANIFESTO`) and a match clock running 00' → 90' → FT | ScrollTrigger |
| 3D background | 18k gold GPU particles morph **ball → running track → `</>` → DNA helix → ball** as you scroll; the cursor pushes them away | Three.js ShaderMaterial |
| Hero | A targeting reticle locks onto the 3D ball, with live SPIN / VEL / TRK readouts and an aim marker that follows the cursor. A player-profile card shows a 92 OVR rating, skill bars and recent form. The full-width name rises in; on scroll it breaks apart while the HUD powers down. | SplitText, anime.js, GSAP quickTo, ScrollTrigger |
| Marquee | Two rows moving in opposite directions; speed and direction follow your scroll | GSAP + Lenis velocity |
| Manifesto | Pinned. Statements light up word by word as you scroll, then hand over to the next one | ScrollTrigger pin + scrub |
| Code Is My Sport | Scroll-lit paragraph and "On the Pitch vs In the Terminal" rows | ScrollTrigger |
| Scoreboard | DK vs BUGS, gold LED counters, possession bar | anime.js |
| The Playbook | Skills as players on a blueprint tactics board. Switch formations, **drag players**, passing lanes redraw | anime.js draggable + drawable |
| Season Highlights | Pinned horizontal scroll of project cards with parallax and 3D tilt | ScrollTrigger containerAnimation |
| Career Track | Running-track timeline with a runner that follows your scroll | ScrollTrigger |
| Let's Play | Contact with a magnetic, reticle-cornered email button | GSAP |

Reduced-motion users get a simple fade instead of the shatter. The particles, the pinned sections and the horizontal scroll adapt on phones.

## Deploy

`npm run build` produces a static `dist/` folder. Drag it onto Netlify, or push the repo to Vercel or GitHub Pages. No server is needed.
