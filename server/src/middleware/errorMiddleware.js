/**
 * TODO: Implement centralized Express error-handling middleware.
 *
 * Suggested steps:
 * 1. Add a `notFound` middleware for unmatched routes (404)
 * 2. Add an `errorHandler(err, req, res, next)` middleware that handles:
 *    - Mongoose CastError (invalid ObjectId -> 400)
 *    - Mongoose ValidationError (-> 400)
 *    - Mongo duplicate key error (code 11000 -> 409)
 *    - Custom statusCode errors and generic 500 fallback
 * 3. Hide stack traces when `process.env.NODE_ENV === 'production'`
 * 4. Register both middlewares after all routes in `server/src/server.js`
 */

export const notFound = (req, res, next) => {
  // TODO: Create a 404 Error and forward it with next(error)
  next();
};

export const errorHandler = (err, _req, res, _next) => {
  // TODO: Replace minimal handler with structured error mapping
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    message: err.message || 'Internal Server Error',
  });
};
