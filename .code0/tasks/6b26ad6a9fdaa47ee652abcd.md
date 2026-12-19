# Add Zod request validation middleware + schemas for incidents and runbooks (POST/PUT/:id), centralized notFound/errorHandler middleware, wire validation into incidentRoutes.js and runbookRoutes.js, register error middleware last in server.js, forward controller errors to next() instead of raw 500 JSON, and apply two safety fixes (escape regex for ?search= in both controllers; clear dangling Incident.runbook references in deleteRunbook). Do not touch authMiddleware.js; do not implement GET /api/incidents/stats or resolvedAt (Task 3).

Plan: `6b26ad6a9fdaa47ee652abcd`
Repositories: v-manas/incident-tracker

## Tasks

- [x] Implement validate.js (validate, validateObjectId, incident/runbook create/update schemas)
- [ ] Apply validate + validateObjectId in incidentRoutes.js and runbookRoutes.js
- [ ] Implement notFound and errorHandler in errorMiddleware.js
- [ ] Register notFound and errorHandler in server.js
- [ ] Forward controller errors to next(error)
- [ ] Escape regex in ?search= handlers and clear dangling runbook refs
- [ ] assign req.body = result.data on success in validate.js

---

Written by code0 when the plan was approved. The plan itself lives outside this
repository — see `~/.code0/plans/` — because a plan can span repositories and is
not a source file. This note is the thread back to it.
