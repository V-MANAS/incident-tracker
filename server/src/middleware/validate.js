import { z } from 'zod';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const runbookRefSchema = z
  .union([z.string(), z.null()])
  .transform((val) => (typeof val === 'string' ? val.trim() : val))
  .refine(
    (val) => val === null || val === '' || OBJECT_ID_REGEX.test(val),
    { message: 'Must be a valid 24-character hexadecimal ObjectId' }
  )
  .transform((val) => (val === '' ? null : val))
  .optional();

const tagsSchema = z
  .array(z.string())
  .transform((tags) => {
    const seen = new Set();
    const deduped = [];
    for (const tag of tags) {
      const trimmed = tag.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(trimmed);
    }
    return deduped;
  })
  .refine((tags) => tags.length <= 20, {
    message: 'Maximum of 20 tags allowed',
  })
  .optional();

export const incidentCreateSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(160),
  description: z.string().trim().max(4000).optional(),
  service: z.string().trim().max(80).optional(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  status: z.enum(['open', 'investigating', 'mitigated', 'resolved']).optional(),
  runbook: runbookRefSchema,
  resolutionNotes: z.string().trim().max(4000).optional(),
});

export const incidentUpdateSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(160).optional(),
  description: z.string().trim().max(4000).optional(),
  service: z.string().trim().max(80).optional(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  status: z.enum(['open', 'investigating', 'mitigated', 'resolved']).optional(),
  runbook: runbookRefSchema,
  resolutionNotes: z.string().trim().max(4000).optional(),
});

export const runbookCreateSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(160),
  service: z.string().trim().min(1, 'Service is required').max(80),
  category: z.string().trim().max(80).optional(),
  tags: tagsSchema,
  content: z.string().min(1, 'Content is required').max(20000),
});

export const runbookUpdateSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(160).optional(),
  service: z.string().trim().min(1, 'Service is required').max(80).optional(),
  category: z.string().trim().max(80).optional(),
  tags: tagsSchema,
  content: z.string().min(1, 'Content is required').max(20000).optional(),
});

export const validate = (schema) => (req, res, next) => {
  try {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({ message: 'Validation failed', errors });
    }
    req.body = result.data;
    return next();
  } catch (err) {
    return next(err);
  }
};

export const validateObjectId = (paramName = 'id') => (req, res, next) => {
  const value = req.params[paramName];
  if (typeof value !== 'string' || !OBJECT_ID_REGEX.test(value)) {
    return res.status(400).json({
      message: 'Invalid ObjectId format',
      errors: [
        {
          path: paramName,
          message: 'Must be a 24-character hexadecimal ObjectId',
        },
      ],
    });
  }
  return next();
};
