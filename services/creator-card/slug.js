const { randomBytes } = require('@app-core/randomness');

const SLUG_MIN_LENGTH = 5;
const SLUG_MAX_LENGTH = 50;
const SLUG_SUFFIX_LENGTH = 6;
const SLUG_ALLOWED_PATTERN = /[^a-z0-9\-_]/g;

function generateSuffix() {
  return randomBytes(SLUG_SUFFIX_LENGTH);
}

function slugifyTitle(title) {
  return title.toLowerCase().replace(/\s+/g, '-').replace(SLUG_ALLOWED_PATTERN, '');
}

function appendSuffix(base) {
  return `${base}-${generateSuffix()}`;
}

async function resolveSlug(title, providedSlug, repository) {
  if (providedSlug) {
    const existing = await repository.findOne({ query: { slug: providedSlug, deleted: null } });
    return { slug: providedSlug, isTaken: !!existing };
  }

  let candidate = slugifyTitle(title);

  if (candidate.length < SLUG_MIN_LENGTH) {
    candidate = appendSuffix(candidate);
  }

  const existing = await repository.findOne({ query: { slug: candidate, deleted: null } });
  if (existing) {
    candidate = appendSuffix(slugifyTitle(title));
  }

  return { slug: candidate.slice(0, SLUG_MAX_LENGTH), isTaken: false };
}

module.exports = { resolveSlug, slugifyTitle, appendSuffix };
