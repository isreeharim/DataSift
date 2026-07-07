import { Router } from 'express';
import {
  listTemplates,
  getTemplate,
  createTemplate,
  updateTemplate,
  deleteTemplate,
} from '../controllers/templateController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { templateSchema } from '../validation/schemas.js';

const router = Router();

router.use(requireAuth);

router.get('/', listTemplates);
router.post('/', validate(templateSchema), createTemplate);
router.get('/:id', getTemplate);
router.patch('/:id', validate(templateSchema.partial()), updateTemplate);
router.delete('/:id', deleteTemplate);

export default router;
