import { Router } from 'express';
import { summary, recordExport, listExports } from '../controllers/analyticsController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { exportRecordSchema } from '../validation/schemas.js';

const router = Router();

router.use(requireAuth);

router.get('/summary', summary);
router.get('/exports', listExports);
router.post('/exports', validate(exportRecordSchema), recordExport);

export default router;
