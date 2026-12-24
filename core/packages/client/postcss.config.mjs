// Tailwind v4 via PostCSS for the Next/Turbopack frontend. Required by
// `@import "tailwindcss"` in app/globals.css so the few utility classes used
// across the site actually render.
import { fileURLToPath } from 'node:url';

export default {
  plugins: {
    '@tailwindcss/postcss': {},
    [fileURLToPath(new URL('./postcss-glisse-frost.cjs', import.meta.url))]: {},
    [fileURLToPath(new URL('./postcss-corner-shapes.cjs', import.meta.url))]: {},
  },
};
