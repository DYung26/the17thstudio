const validator = require('@app-core/validator');
const { CreatorCardMessages } = require('@app/messages');
const creatorCardRepository = require('@app/repository/creator-card');
const { resolveSlug } = require('./slug');
const { serializeCard } = require('./serialize');
const throwBusinessError = require('./throw-business-error');
const ERROR_CODES = require('./error-codes');

const ALPHANUMERIC_PATTERN = /^[a-zA-Z0-9]+$/;

const createCardSpec = `root {
  title string<trim|minLength:3|maxLength:100>
  description? string<maxLength:500>
  slug? string<minLength:5|maxLength:50>
  creator_reference string<length:20>
  links[]? {
    title string<minLength:1|maxLength:100>
    url string<maxLength:200|startsWith:http>
  }
  service_rates? {
    currency string(NGN|USD|GBP|GHS)
    rates[] {
      name string<minLength:3|maxLength:100>
      description? string<maxLength:250>
      amount number
    }
  }
  status string(draft|published)
  access_type? string(public|private)
  access_code? string<length:6>
}`;

const parsedCreateCardSpec = validator.parse(createCardSpec);

function validateAccessCode(body) {
  const isPrivate = body.access_type === 'private';
  const hasAccessCode = body.access_code !== undefined && body.access_code !== null;

  if (isPrivate && !hasAccessCode) {
    throwBusinessError(CreatorCardMessages.ACCESS_CODE_REQUIRED, ERROR_CODES.ACCESS_CODE_REQUIRED);
  }

  if (!isPrivate && hasAccessCode) {
    throwBusinessError(
      CreatorCardMessages.ACCESS_CODE_NOT_ALLOWED,
      ERROR_CODES.ACCESS_CODE_NOT_ALLOWED
    );
  }

  if (hasAccessCode && !ALPHANUMERIC_PATTERN.test(body.access_code)) {
    const error = new Error('access_code must contain only letters and numbers');
    error.isApplicationError = true;
    error.errorCode = 'SPCL_VALIDATION';
    error.details = [{ field: 'access_code', message: 'access_code must be alphanumeric' }];
    throw error;
  }
}

function validateServiceRatesAmounts(serviceRates) {
  if (!serviceRates) return;

  serviceRates.rates.forEach((rate, index) => {
    if (!Number.isInteger(rate.amount) || rate.amount < 1) {
      const error = new Error(
        `service_rates.rates[${index}].amount must be a positive integer (min 1, no decimals)`
      );
      error.isApplicationError = true;
      error.errorCode = 'SPCL_VALIDATION';
      error.details = [
        {
          field: `service_rates.rates[${index}].amount`,
          message: 'Amount must be a positive integer',
        },
      ];
      throw error;
    }
  });
}

function validateSlugCharacters(slug) {
  if (!slug) return;
  const SLUG_PATTERN = /^[a-zA-Z0-9\-_]+$/;
  if (!SLUG_PATTERN.test(slug)) {
    const error = new Error('slug may only contain letters, numbers, hyphens and underscores');
    error.isApplicationError = true;
    error.errorCode = 'SPCL_VALIDATION';
    error.details = [{ field: 'slug', message: 'Invalid slug format' }];
    throw error;
  }
}

async function createCreatorCard(body) {
  const validated = validator.validate(body, parsedCreateCardSpec);

  validateSlugCharacters(validated.slug);
  validateServiceRatesAmounts(validated.service_rates);
  validateAccessCode(validated);

  const { slug, isTaken } = await resolveSlug(
    validated.title,
    validated.slug,
    creatorCardRepository
  );

  if (isTaken) {
    throwBusinessError(CreatorCardMessages.SLUG_TAKEN, ERROR_CODES.SLUG_TAKEN);
  }

  const now = Date.now();

  const doc = await creatorCardRepository.create({
    title: validated.title,
    description: validated.description ?? null,
    slug,
    creator_reference: validated.creator_reference,
    links: validated.links ?? [],
    service_rates: validated.service_rates ?? null,
    status: validated.status,
    access_type: validated.access_type ?? 'public',
    access_code: validated.access_code ?? null,
    created: now,
    updated: now,
    deleted: null,
  });

  return {
    message: CreatorCardMessages.CREATED,
    data: serializeCard(doc, { includeAccessCode: true }),
  };
}

module.exports = createCreatorCard;
