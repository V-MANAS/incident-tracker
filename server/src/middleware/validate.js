/**
 * TODO: Implement Zod request validation middleware for Incident and Runbook routes.
 *
 * Suggested steps:
 * 1. Install zod: `npm install zod` (inside server/)
 * 2. Define schemas for create/update Incident and create/update Runbook payloads
 * 3. Export a `validate(schema)` middleware that parses `req.body` and returns 400
 *    with structured field errors on failure
 * 4. Wire it into `server/src/routes/incidentRoutes.js` and `server/src/routes/runbookRoutes.js`
 */

export const validate = (_schema) => (_req, _res, next) => {
  // TODO: Replace pass-through with Zod schema validation
  next();
};
