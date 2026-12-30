import { useEffect } from 'react';

// Must match <title> in index.html.
const SHELL_TITLE = 'RentStay — Rent. Stay. Manage.';
let siteTitle = SHELL_TITLE;

/** Apply the site name from Site Settings, unless the page has its own title. */
export function setSiteTitle(name) {
  if (document.title === siteTitle) document.title = name;
  siteTitle = name;
}

/** Give this page its own browser title; the site title returns on leaving. */
export function usePageTitle(title) {
  useEffect(() => {
    if (!title) return undefined;
    document.title = title;
    return () => { document.title = siteTitle; };
  }, [title]);
}
