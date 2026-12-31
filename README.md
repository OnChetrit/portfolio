# On Chetrit / Portfolio in motion

A work-first React, TypeScript and Vite portfolio. The WebGL showcase uses React Three Fiber and Three.js, with pointer/drag-driven camera-relative object transforms and a keyboard-accessible featured project selector. Reduced motion and WebGL fallback preserve the content. The project index has Web/Mobile filters, real screenshots where available, explicitly labelled product illustrations elsewhere, and direct source links.

## Development
Node 24 and npm.
```
npm ci
npm run dev
npm run lint
npm run build
npm test
```
Tests exercise the production build at /portfolio/. Edit project details in src/content.ts. Three.js device geometry and interaction live in src/Scene.tsx. The resume is the current approved CV in public/On-Chetrit-CV.pdf.

The public URL remains https://onchetrit.github.io/portfolio/. Build with npm run build and publish the contents of dist/ to the existing gh-pages branch root. Earlier versions are retained in Git history.
