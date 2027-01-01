/**
 * Remembering who sent a visitor.
 *
 * A host opens an intern's link, looks around, and signs up later. Without
 * this the code is lost the moment they leave the sign-up page and the intern
 * is never credited.
 */
const KEY = 'rentstay_referral';
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export const rememberReferral = (code) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
  } catch { /* private browsing: the code still works on this page */ }
};

export const recallReferral = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    return saved && Date.now() - saved.at < MAX_AGE_MS ? saved.code : '';
  } catch {
    return '';
  }
};

export const forgetReferral = () => {
  try { localStorage.removeItem(KEY); } catch { /* nothing saved */ }
};

export const referralLink = (code, type) =>
  `${window.location.origin}/register?type=${type}&ref=${encodeURIComponent(code)}`;
