import { Router } from 'express';
import {
  createRunbook,
  deleteRunbook,
  getRunbookById,
  getRunbooks,
  updateRunbook,
} from '../controllers/runbookController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  runbookCreateSchema,
  runbookUpdateSchema,
  validate,
  validateObjectId,
} from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.route('/').get(getRunbooks).post(validate(runbookCreateSchema), createRunbook);
router
  .route('/:id')
  .get(validateObjectId('id'), getRunbookById)
  .put(validateObjectId('id'), validate(runbookUpdateSchema), updateRunbook)
  .delete(validateObjectId('id'), deleteRunbook);

export default router;
