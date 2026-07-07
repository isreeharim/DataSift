import { Router } from 'express';
import {
  listHistory,
  deleteHistory,
  clearHistory,
  toggleFavorite,
  duplicateHistory,
} from '../controllers/historyController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listHistory);
router.delete('/', clearHistory);
router.delete('/:id', deleteHistory);
router.patch('/:id/favorite', toggleFavorite);
router.post('/:id/duplicate', duplicateHistory);

export default router;
