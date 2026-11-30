'use client';

import dynamic from 'next/dynamic';

/** Development aids are for `next dev` only. */
export const devToolsEnabled = (env: string | undefined): boolean => env === 'development';

// Agentation (PolyForm Shield 1.0.0, a dev dependency) is the toolbar the person uses to send UI
// feedback. The check is on `process.env.NODE_ENV` written out, so a production build replaces it
// with "production", drops this import, and ships no part of Agentation.
const Agentation =
  process.env.NODE_ENV === 'development'
    ? dynamic(() => import('agentation').then((module) => module.Agentation), { ssr: false })
    : null;

/** The development toolbar, in the corner of the page. Nothing outside `next dev`. */
export function DevTools() {
  if (!devToolsEnabled(process.env.NODE_ENV) || Agentation === null) return null;
  return <Agentation />;
}
