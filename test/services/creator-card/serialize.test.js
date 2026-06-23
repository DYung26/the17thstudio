const { expect } = require('chai');
const { serializeCard } = require('@app/services/creator-card/serialize');

describe('services/creator-card/serialize', () => {
  const baseDoc = {
    _id: '01JG8XYZA2B3C4D5E6F7G8H9J0',
    title: 'George Cooks',
    description: 'Weekly cooking podcast',
    slug: 'george-cooks',
    creator_reference: 'crt_8f2k1m9x4p7w3q5z',
    links: [{ title: 'YouTube', url: 'https://youtube.com/@georgecooks' }],
    service_rates: { currency: 'NGN', rates: [] },
    status: 'published',
    access_type: 'public',
    access_code: 'A1B2C3',
    created: 1767052800000,
    updated: 1767052800000,
    deleted: null,
  };

  it('maps _id to id and never exposes _id', () => {
    const card = serializeCard(baseDoc);

    expect(card.id).to.eql(baseDoc._id);
    expect(card).to.not.have.property('_id');
  });

  it('omits access_code by default', () => {
    const card = serializeCard(baseDoc);

    expect(card).to.not.have.property('access_code');
  });

  it('includes access_code when explicitly requested', () => {
    const card = serializeCard(baseDoc, { includeAccessCode: true });

    expect(card.access_code).to.eql('A1B2C3');
  });

  it('defaults access_code to null when requested but absent on the document', () => {
    const card = serializeCard({ ...baseDoc, access_code: undefined }, { includeAccessCode: true });

    expect(card.access_code).to.be.null;
  });

  it('defaults description, service_rates and deleted to null when absent', () => {
    const card = serializeCard({
      ...baseDoc,
      description: undefined,
      service_rates: undefined,
      deleted: undefined,
    });

    expect(card.description).to.be.null;
    expect(card.service_rates).to.be.null;
    expect(card.deleted).to.be.null;
  });

  it('defaults links to an empty array when absent', () => {
    const card = serializeCard({ ...baseDoc, links: undefined });

    expect(card.links).to.eql([]);
  });

  it('preserves all other fields verbatim', () => {
    const card = serializeCard(baseDoc);

    expect(card.title).to.eql(baseDoc.title);
    expect(card.slug).to.eql(baseDoc.slug);
    expect(card.creator_reference).to.eql(baseDoc.creator_reference);
    expect(card.status).to.eql(baseDoc.status);
    expect(card.access_type).to.eql(baseDoc.access_type);
    expect(card.created).to.eql(baseDoc.created);
    expect(card.updated).to.eql(baseDoc.updated);
  });
});
