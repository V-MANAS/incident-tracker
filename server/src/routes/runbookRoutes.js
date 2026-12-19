import { Router } from 'express';
import {
  createRunbook,
  deleteRunbook,
  getRunbookById,
  getRunbooks,
  updateRunbook,
} from '../controllers/runbookController.js';
import { protect } from '../middleware/authMiddleware.js';
// TODO: Import Zod validation middleware and schemas from '../middleware/validate.js'

const router = Router();

router.use(protect);

router.route('/').get(getRunbooks).post(createRunbook);
router.route('/:id').get(getRunbookById).put(updateRunbook).delete(deleteRunbook);

export default router;
