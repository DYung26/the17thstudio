const validator = require('@app-core/validator');
const { ERROR_CODE } = require('@app-core/errors');
const { CreatorCardMessages } = require('@app/messages');
const creatorCardRepository = require('@app/repository/creator-card');
const { serializeCard } = require('./serialize');
const throwBusinessError = require('./throw-business-error');
const ERROR_CODES = require('./error-codes');

const deleteCardSpec = `root {
  creator_reference string<length:20>
}`;

const parsedDeleteCardSpec = validator.parse(deleteCardSpec);

async function deleteCreatorCard(slug, body) {
  const validated = validator.validate(body, parsedDeleteCardSpec);

  const card = await creatorCardRepository.findOne({ query: { slug, deleted: null } });

  if (!card) {
    throwBusinessError(
      CreatorCardMessages.CARD_NOT_FOUND,
      ERROR_CODES.CARD_NOT_FOUND,
      ERROR_CODE.BUSINESS_NOT_FOUND
    );
  }

  if (card.creator_reference !== validated.creator_reference) {
    throwBusinessError(
      CreatorCardMessages.OWNERSHIP_MISMATCH,
      ERROR_CODES.OWNERSHIP_MISMATCH,
      ERROR_CODE.BUSINESS_FORBIDDEN
    );
  }

  const deletedAt = Date.now();

  await creatorCardRepository.updateOne({
    query: { _id: card._id },
    updateValues: { deleted: deletedAt, updated: deletedAt },
  });

  const deletedCard = { ...card, deleted: deletedAt, updated: deletedAt };

  return {
    message: CreatorCardMessages.DELETED,
    data: serializeCard(deletedCard, { includeAccessCode: true }),
  };
}

module.exports = deleteCreatorCard;
