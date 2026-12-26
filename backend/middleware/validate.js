const AppError = require('../utils/AppError');

/**
 * validate({ body, query, params }) checks each part against a zod schema and
 * puts the cleaned values on req.valid. Unknown fields are dropped.
 */
const validate = (schemas) => (req, res, next) => {
  req.valid = req.valid || {};
  for (const [part, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      const errors = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      return next(new AppError(400, 'VALIDATION_ERROR', errors[0].message, { errors }));
    }
    req.valid[part] = result.data;
  }
  return next();
};

module.exports = validate;
