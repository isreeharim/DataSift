import { Router } from 'express';
import { fetchExternal } from '../controllers/proxyController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { proxyLimiter } from '../middleware/rateLimit.js';
import { proxyFetchSchema } from '../validation/schemas.js';

const router = Router();

router.post('/fetch', requireAuth, proxyLimiter, validate(proxyFetchSchema), fetchExternal);

export default router;
