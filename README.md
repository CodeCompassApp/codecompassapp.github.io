# codecompassapp.github.io

The website of [Code Compass](https://codecompassapp.github.io), a native Mac app for coding agents
(Claude Code, Codex, OpenRouter) and pull requests.

Static HTML, CSS and JavaScript, no build step. Served by GitHub Pages from `main`.

- `index.html`, `site.css`, `site.js`: the home page. Three.js (hero), GSAP + ScrollTrigger and Lenis load from CDNs.
  The home page is kept short: a big line and one sentence per section, pictures and motion do the rest.
- `scenes.css`, `scenes.js`: the home page's scroll scenes after the race (words that light up, rising headings,
  the pinned pull request showcase, counters, the phones, the rules).
- `guide.html`, `guide.css`: the Guide. Every detail and the FAQ live here, not on the home page.
- `assets/real/`: real renders of the app (its snapshot tests), framed as Mac windows. Projects shown are made-up.
- `assets/brand/`: the logo, rendered from the app's `BrandMark`.

Preview locally: `python3 -m http.server 8000` and open http://localhost:8000.
