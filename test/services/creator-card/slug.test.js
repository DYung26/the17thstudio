const { expect } = require('chai');
const { resolveSlug, slugifyTitle, appendSuffix } = require('@app/services/creator-card/slug');

function createRepository({ existingSlugs = [] } = {}) {
  return {
    async findOne({ query }) {
      return existingSlugs.includes(query.slug) ? { slug: query.slug } : null;
    },
  };
}

describe('services/creator-card/slug', () => {
  describe('slugifyTitle', () => {
    it('lowercases the title and replaces whitespace with hyphens', () => {
      expect(slugifyTitle('George Cooks')).to.eql('george-cooks');
    });

    it('strips characters outside letters, numbers, hyphens and underscores', () => {
      expect(slugifyTitle('Ada! Designs_Things?')).to.eql('ada-designs_things');
    });

    it('collapses repeated whitespace into a single hyphen', () => {
      expect(slugifyTitle('A   B')).to.eql('a-b');
    });
  });

  describe('appendSuffix', () => {
    it('appends a 6-character alphanumeric suffix to the base slug', () => {
      expect(appendSuffix('cook')).to.match(/^cook-[a-f0-9]{6}$/);
    });
  });

  describe('resolveSlug', () => {
    it('returns the provided slug as taken when it already exists', async () => {
      const repository = createRepository({ existingSlugs: ['george-cooks'] });

      const { slug, isTaken } = await resolveSlug('George Cooks', 'george-cooks', repository);

      expect(slug).to.eql('george-cooks');
      expect(isTaken).to.be.true;
    });

    it('returns the provided slug as available when it does not exist', async () => {
      const repository = createRepository();

      const { slug, isTaken } = await resolveSlug('George Cooks', 'george-cooks', repository);

      expect(slug).to.eql('george-cooks');
      expect(isTaken).to.be.false;
    });

    it('auto-generates a slug from the title when none is provided', async () => {
      const repository = createRepository();

      const { slug, isTaken } = await resolveSlug('Ada Designs Things', undefined, repository);

      expect(slug).to.eql('ada-designs-things');
      expect(isTaken).to.be.false;
    });

    it('appends a random suffix when the slugified title is shorter than 5 characters', async () => {
      const repository = createRepository();

      const { slug, isTaken } = await resolveSlug('A B', undefined, repository);

      expect(slug).to.match(/^a-b-[a-f0-9]{6}$/);
      expect(isTaken).to.be.false;
    });

    it('appends a random suffix when the auto-generated slug is already taken', async () => {
      const repository = createRepository({ existingSlugs: ['ada-designs-things'] });

      const { slug, isTaken } = await resolveSlug('Ada Designs Things', undefined, repository);

      expect(slug).to.match(/^ada-designs-things-[a-f0-9]{6}$/);
      expect(isTaken).to.be.false;
    });

    it('truncates auto-generated slugs to 50 characters', async () => {
      const repository = createRepository();

      const { slug } = await resolveSlug('a'.repeat(80), undefined, repository);

      expect(slug.length).to.be.at.most(50);
    });
  });
});
