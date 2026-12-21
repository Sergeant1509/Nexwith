// Browser validation for usability. Firestore rules enforce the submitted schema.
export const limits = {
  name: 100, email: 254, phone: 25, city: 100, education: 250, about: 3000,
  resumeLink: 2048, links: 2048
};

export function validEmail(value) {
  return typeof value === 'string' && value.length <= limits.email &&
    /^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,63}$/i.test(value);
}

export function safeLink(value, resume = false) {
  if (typeof value !== 'string' || value.length > limits.links) return '';
  const input = value.trim();
  if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,63}([/?#][^\s\\]*)?$/i.test(input)) return '';
  try {
    const url = new URL(input);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    if (resume && (!['drive.google.com', 'docs.google.com'].includes(url.hostname) ||
        url.pathname === '/')) return '';
    return url.href.length <= limits.links ? url.href : '';
  } catch {
    return '';
  }
}
