const { expect } = require('chai');
const { MockModelStubs } = require('@app/mock-models');
const deleteCreatorCard = require('@app/services/creator-card/delete');

describe('services/creator-card/delete', () => {
  let stubHandle;

  afterEach(() => {
    if (stubHandle) {
      stubHandle.revert();
      stubHandle = null;
    }
  });

  it('soft-deletes an existing card and returns it in the creation response shape', async () => {
    stubHandle = MockModelStubs.CreatorCard.configureStubs({
      method: 'findOne',
      docConfig: {
        slug: 'delete-me-card',
        status: 'published',
        deleted: null,
        creator_reference: 'crt_z9z9z9z9z9z9z9z9',
      },
    });

    const { message, data } = await deleteCreatorCard('delete-me-card', {
      creator_reference: 'crt_z9z9z9z9z9z9z9z9',
    });

    expect(message).to.be.a('string');
    expect(data.slug).to.eql('delete-me-card');
    expect(data.deleted).to.be.a('number');
    expect(data.id).to.be.a('string');
    expect(data).to.not.have.property('_id');
  });

  it('rejects deletion when creator_reference does not match the card owner (AC02)', async () => {
    stubHandle = MockModelStubs.CreatorCard.configureStubs({
      method: 'findOne',
      docConfig: {
        slug: 'delete-me-card',
        status: 'published',
        deleted: null,
        creator_reference: 'crt_z9z9z9z9z9z9z9z9',
      },
    });

    let caughtError;
    try {
      await deleteCreatorCard('delete-me-card', {
        creator_reference: 'crt_someoneelse9z9z9',
      });
    } catch (error) {
      caughtError = error;
    }

    expect(caughtError).to.exist;
    expect(caughtError.businessCode).to.eql('AC02');
  });

  it('throws NF01 when no card exists for the slug', async () => {
    stubHandle = MockModelStubs.CreatorCard.configureStubs({ method: 'findOne', mockNull: true });

    let caughtError;
    try {
      await deleteCreatorCard('does-not-exist-123', {
        creator_reference: 'crt_z9z9z9z9z9z9z9z9',
      });
    } catch (error) {
      caughtError = error;
    }

    expect(caughtError).to.exist;
    expect(caughtError.businessCode).to.eql('NF01');
  });

  it('rejects a creator_reference that is not exactly 20 characters', async () => {
    let caughtError;
    try {
      await deleteCreatorCard('delete-me-card', { creator_reference: 'too-short' });
    } catch (error) {
      caughtError = error;
    }

    expect(caughtError).to.exist;
    expect(caughtError.isApplicationError).to.be.true;
  });
});
