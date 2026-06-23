const { ERROR_CODE } = require('@app-core/errors');

function throwBusinessError(message, businessCode, errorCode = ERROR_CODE.INVLDREQ) {
  const error = new Error(message);
  error.isApplicationError = true;
  error.errorCode = errorCode;
  error.businessCode = businessCode;
  throw error;
}

module.exports = throwBusinessError;
