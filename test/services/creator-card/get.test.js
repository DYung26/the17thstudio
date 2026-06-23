const { expect } = require('chai');
const { MockModelStubs } = require('@app/mock-models');
const getCreatorCard = require('@app/services/creator-card/get');

describe('services/creator-card/get', () => {
  let stubHandle;

  afterEach(() => {
    if (stubHandle) {
      stubHandle.revert();
      stubHandle = null;
    }
  });

  function stubCardNotFound() {
    stubHandle = MockModelStubs.CreatorCard.configureStubs({ method: 'findOne', mockNull: true });
  }

  function stubCard(overrides) {
    stubHandle = MockModelStubs.CreatorCard.configureStubs({
      method: 'findOne',
      docConfig: overrides,
    });
  }

  async function captureError(slug, queryAccessCode) {
    let caughtError;
    try {
      await getCreatorCard(slug, queryAccessCode);
    } catch (error) {
      caughtError = error;
    }
    return caughtError;
  }

  it('returns a public published card without the access_code field', async () => {
    stubCard({
      slug: 'george-cooks',
      status: 'published',
      access_type: 'public',
      access_code: null,
    });

    const { data } = await getCreatorCard('george-cooks');

    expect(data.slug).to.eql('george-cooks');
    expect(data).to.not.have.property('access_code');
    expect(data).to.not.have.property('_id');
  });

  it('returns a private card when the correct access_code is supplied', async () => {
    stubCard({
      slug: 'vip-rate-card',
      status: 'published',
      access_type: 'private',
      access_code: 'A1B2C3',
    });

    const { data } = await getCreatorCard('vip-rate-card', 'A1B2C3');

    expect(data.slug).to.eql('vip-rate-card');
    expect(data).to.not.have.property('access_code');
  });

  it('throws NF01 when no card exists for the slug', async () => {
    stubCardNotFound();

    const error = await captureError('does-not-exist-123');

    expect(error).to.exist;
    expect(error.businessCode).to.eql('NF01');
  });

  it('throws NF02 when the card exists but is a draft', async () => {
    stubCard({ slug: 'my-draft-card', status: 'draft', access_type: 'public' });

    const error = await captureError('my-draft-card');

    expect(error).to.exist;
    expect(error.businessCode).to.eql('NF02');
  });

  it('throws AC03 when a private card is requested without an access_code', async () => {
    stubCard({
      slug: 'vip-rate-card',
      status: 'published',
      access_type: 'private',
      access_code: 'A1B2C3',
    });

    const error = await captureError('vip-rate-card');

    expect(error).to.exist;
    expect(error.businessCode).to.eql('AC03');
  });

  it('throws AC04 when a private card is requested with the wrong access_code', async () => {
    stubCard({
      slug: 'vip-rate-card',
      status: 'published',
      access_type: 'private',
      access_code: 'A1B2C3',
    });

    const error = await captureError('vip-rate-card', 'WRONG1');

    expect(error).to.exist;
    expect(error.businessCode).to.eql('AC04');
  });
});
