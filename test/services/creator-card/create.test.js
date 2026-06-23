const { expect } = require('chai');
const { MockModelStubs } = require('@app/mock-models');
const createCreatorCard = require('@app/services/creator-card/create');

describe('services/creator-card/create', () => {
  let stubHandle;

  afterEach(() => {
    if (stubHandle) {
      stubHandle.revert();
      stubHandle = null;
    }
  });

  function stubSlugAvailable() {
    stubHandle = MockModelStubs.CreatorCard.configureStubs({
      method: 'findOne',
      mockNull: true,
    });
  }

  function stubSlugTaken(slug) {
    stubHandle = MockModelStubs.CreatorCard.configureStubs({
      method: 'findOne',
      docConfig: { slug },
    });
  }

  async function captureError(payload) {
    let caughtError;
    try {
      await createCreatorCard(payload);
    } catch (error) {
      caughtError = error;
    }
    return caughtError;
  }

  it('creates a public, published card with an explicit slug', async () => {
    stubSlugAvailable();

    const { message, data } = await createCreatorCard({
      title: 'George Cooks',
      creator_reference: 'crt_8f2k1m9x4p7w3q5z',
      slug: 'george-cooks',
      status: 'published',
    });

    expect(message).to.be.a('string');
    expect(data.slug).to.eql('george-cooks');
    expect(data.access_type).to.eql('public');
    expect(data.access_code).to.be.null;
    expect(data.id).to.be.a('string');
    expect(data).to.not.have.property('_id');
  });

  it('auto-generates a slug from the title when none is provided', async () => {
    stubSlugAvailable();

    const { data } = await createCreatorCard({
      title: 'Ada Designs Things',
      creator_reference: 'crt_a1b2c3d4e5f6g7h8',
      status: 'published',
    });

    expect(data.slug).to.eql('ada-designs-things');
  });

  it('creates a private card and returns the access_code on creation', async () => {
    stubSlugAvailable();

    const { data } = await createCreatorCard({
      title: 'VIP Rate Card',
      creator_reference: 'crt_x9y8z7w6v5u4t3s2',
      status: 'published',
      access_type: 'private',
      access_code: 'A1B2C3',
    });

    expect(data.access_type).to.eql('private');
    expect(data.access_code).to.eql('A1B2C3');
  });

  it('rejects a client-provided slug that is already taken (SL02)', async () => {
    stubSlugTaken('george-cooks');

    const error = await captureError({
      title: 'Another George',
      creator_reference: 'crt_m1n2b3v4c5x6z7l8',
      slug: 'george-cooks',
      status: 'published',
    });

    expect(error).to.exist;
    expect(error.businessCode).to.eql('SL02');
  });

  it('rejects a private card missing access_code (AC01)', async () => {
    const error = await captureError({
      title: 'Secret Card',
      creator_reference: 'crt_q1w2e3r4t5y6u7i8',
      status: 'published',
      access_type: 'private',
    });

    expect(error).to.exist;
    expect(error.businessCode).to.eql('AC01');
  });

  it('rejects access_code set on a public card (AC05)', async () => {
    const error = await captureError({
      title: 'Public Card',
      creator_reference: 'crt_q1w2e3r4t5y6u7i8',
      status: 'published',
      access_type: 'public',
      access_code: 'A1B2C3',
    });

    expect(error).to.exist;
    expect(error.businessCode).to.eql('AC05');
  });

  it('rejects a non-alphanumeric access_code', async () => {
    const error = await captureError({
      title: 'Secret Card',
      creator_reference: 'crt_q1w2e3r4t5y6u7i8',
      status: 'published',
      access_type: 'private',
      access_code: 'A1B2!!',
    });

    expect(error).to.exist;
    expect(error.isApplicationError).to.be.true;
  });

  it('rejects a decimal service rate amount', async () => {
    const error = await captureError({
      title: 'Decimal Rate Card',
      creator_reference: 'crt_q1w2e3r4t5y6u7i8',
      status: 'published',
      service_rates: {
        currency: 'USD',
        rates: [{ name: 'Consult Call', amount: 100.5 }],
      },
    });

    expect(error).to.exist;
    expect(error.isApplicationError).to.be.true;
  });

  it('rejects a negative service rate amount', async () => {
    const error = await captureError({
      title: 'Negative Rate Card',
      creator_reference: 'crt_q1w2e3r4t5y6u7i8',
      status: 'published',
      service_rates: {
        currency: 'USD',
        rates: [{ name: 'Consult Call', amount: -100 }],
      },
    });

    expect(error).to.exist;
    expect(error.isApplicationError).to.be.true;
  });

  it('rejects slug characters outside letters, numbers, hyphens and underscores', async () => {
    const error = await captureError({
      title: 'Bad Slug Card',
      creator_reference: 'crt_q1w2e3r4t5y6u7i8',
      status: 'published',
      slug: 'bad slug!!',
    });

    expect(error).to.exist;
    expect(error.isApplicationError).to.be.true;
  });
});
