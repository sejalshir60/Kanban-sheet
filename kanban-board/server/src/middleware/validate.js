const ApiError = require('../utils/ApiError');

// validate(schema) checks req.body; validate(schema, 'query') checks req.query.
// Unknown fields are stripped, so clients cannot sneak in extra data (e.g. "user").
module.exports = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source], {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const details = error.details.map((d) => ({
      field: d.path.join('.'),
      message: d.message.replace(/"/g, ''),
    }));
    return next(new ApiError(400, 'Validation failed', details));
  }

  req[source] = value;
  next();
};
