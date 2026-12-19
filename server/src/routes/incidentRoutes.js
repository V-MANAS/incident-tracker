import { Router } from 'express';
import {
  createIncident,
  deleteIncident,
  getIncidentById,
  getIncidents,
  getIncidentStats,
  updateIncident,
} from '../controllers/incidentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import { incidentCreateSchema, incidentUpdateSchema } from '../middleware/validate.js';

const router = Router();

router.use(protect);

// Keep /stats above /:id so Express doesn't treat "stats" as an ObjectId
router.get('/stats', getIncidentStats);

router.route('/').get(getIncidents).post(validate(incidentCreateSchema), createIncident);
router.route('/:id').get(validateObjectId('id'), getIncidentById).put(validate(incidentUpdateSchema), validateObjectId('id'), updateIncident).delete(validateObjectId('id'), deleteIncident);

export default router;
