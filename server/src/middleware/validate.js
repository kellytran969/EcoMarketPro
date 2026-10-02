const { validationResult } = require('express-validator');

/**
 * Express middleware: if express-validator found errors, respond 400 with
 * a compact list of { field, message } entries.
 */
function handleValidation(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }
  return res.status(400).json({
    error: 'Validation failed',
    details: result.array().map((e) => ({ field: e.path, message: e.msg })),
  });
}

module.exports = { handleValidation };
