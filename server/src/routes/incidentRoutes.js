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
// TODO: Import Zod validation middleware and schemas from '../middleware/validate.js'

const router = Router();

router.use(protect);

// Keep /stats above /:id so Express doesn't treat "stats" as an ObjectId
router.get('/stats', getIncidentStats);

router.route('/').get(getIncidents).post(createIncident);
router.route('/:id').get(getIncidentById).put(updateIncident).delete(deleteIncident);

export default router;
