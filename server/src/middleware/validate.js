/**
 * Zod request validation middleware for Incident and Runbook routes.
 */

import { z } from 'zod';

const incidentCreateSchema = z.object({
  title: z.string().trim().max(160),
  description: z.string().max(4000),
  service: z.string().trim().max(80),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  status: z.enum(['open', 'investigating', 'mitigated', 'resolved']),
  runbook: z.string().optional(),
  resolutionNotes: z.string().max(4000),
});

const incidentUpdateSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  service: z.string().optional(),
  severity: z.string().optional(),
  status: z.string().optional(),
  runbook: z.string().optional(),
  resolutionNotes: z.string().optional(),
});

const runbookCreateSchema = z.object({
  title: z.string().trim().max(160),
  service: z.string().trim().max(80),
  category: z.string().trim().max(80),
  tags: z.array(z.string()),
  content: z.string().max(20000),
});

const runbookUpdateSchema = z.object({
  title: z.string().optional(),
  service: z.string().optional(),
  category: z.string().optional(),
  tags: z.array(z.string()),
  content: z.string().optional(),
});

export const validate = (_schema) => (_req, _res, next) => {
  try {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const issues = result.error.issues.map(issue => ({
        path: issue.path,
        message: issue.issue.message,
      }));
      return _res.status(400).json({ message: 'Validation failed', errors: issues });
    }
    req.body = result.data;
    next();
  } catch (err) {
    return _res.status(500).json({ error: err.message });
  }
};

export const validateObjectId = (paramName = 'id') => (_req, _res, next) => {
  const value = req.params[paramName] || req.body[paramName];
  if (value !== undefined && !/^[0-9a-fA-F]{24}$/.test(value)) {
    return _res.status(400).json({ message: 'Invalid ObjectId format', errors: [{ path: '/:id', message: 'Must be a 24-character hexadecimal ObjectId' }] });
  }
  next();
};

export default { validate, validateObjectId };
