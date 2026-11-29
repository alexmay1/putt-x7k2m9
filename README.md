# PuttGuide

A putting-aim web app for iPhone. Open it in Safari, then use Share and Add to Home Screen.

Version 1 draws make lines from a LiDAR scan you import, or from a practice slope. You place the ball and the hole. It does not read the green live through the camera.

- Home: `index.html`
- Simulator: `green-sim.html`
- Camera aim: `ar-view.html` (`?demo=1`, `?mode=indoor`)
- Scan check: `capture-mobile.html`

Automated tests live in `tests/` (`npm test`). They are not part of the site.
