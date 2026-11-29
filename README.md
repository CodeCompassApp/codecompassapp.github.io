# codecompassapp.github.io

The website of [Code Compass](https://codecompassapp.github.io), a native Mac app for coding agents
(Claude Code, Codex, OpenRouter) and pull requests.

Static HTML, CSS and JavaScript, no build step. Served by GitHub Pages from `main`.

- `index.html`, `site.css`, `site.js`: the page. Three.js (hero), GSAP + ScrollTrigger and Lenis load from CDNs.
- `assets/real/`: real renders of the app (its snapshot tests), framed as Mac windows. Projects shown are made-up.
- `assets/brand/`: the logo, rendered from the app's `BrandMark`.

Preview locally: `python3 -m http.server 8000` and open http://localhost:8000.
