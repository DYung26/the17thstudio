const { ERROR_CODE } = require('@app-core/errors');
const { CreatorCardMessages } = require('@app/messages');
const creatorCardRepository = require('@app/repository/creator-card');
const { serializeCard } = require('./serialize');
const throwBusinessError = require('./throw-business-error');
const ERROR_CODES = require('./error-codes');

async function getCreatorCard(slug, queryAccessCode) {
  const card = await creatorCardRepository.findOne({ query: { slug, deleted: null } });

  if (!card) {
    throwBusinessError(
      CreatorCardMessages.CARD_NOT_FOUND,
      ERROR_CODES.CARD_NOT_FOUND,
      ERROR_CODE.BUSINESS_NOT_FOUND
    );
  }

  if (card.status === 'draft') {
    throwBusinessError(
      CreatorCardMessages.CARD_IS_DRAFT,
      ERROR_CODES.CARD_IS_DRAFT,
      ERROR_CODE.BUSINESS_NOT_FOUND
    );
  }

  if (card.access_type === 'private') {
    if (!queryAccessCode) {
      throwBusinessError(
        CreatorCardMessages.CARD_ACCESS_CODE_REQUIRED,
        ERROR_CODES.CARD_ACCESS_CODE_REQUIRED,
        ERROR_CODE.BUSINESS_FORBIDDEN
      );
    }

    if (queryAccessCode !== card.access_code) {
      throwBusinessError(
        CreatorCardMessages.INVALID_ACCESS_CODE,
        ERROR_CODES.INVALID_ACCESS_CODE,
        ERROR_CODE.BUSINESS_FORBIDDEN
      );
    }
  }

  return {
    message: CreatorCardMessages.RETRIEVED,
    data: serializeCard(card, { includeAccessCode: false }),
  };
}

module.exports = getCreatorCard;
