/**
 * The app's public URL prefix for `window.open` to new tabs (the react-router basename in main.tsx).
 * NOT `import.meta.env.BASE_URL` — that is the Vite asset base (`/assets/sewar/sewar/`) in the build,
 * so opening `${BASE_URL}/system` 404s on a static asset path. The SPA is served at `/sewar`.
 */
export const SYSTEM_BASE = "/sewar";
