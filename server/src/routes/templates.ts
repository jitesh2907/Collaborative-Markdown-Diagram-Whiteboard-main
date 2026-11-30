import { Router } from 'express';
import { STARTER_TEMPLATES } from '../db/templates.js';

const router = Router();

router.get('/', (req, res) => {
  res.json({
    templates: STARTER_TEMPLATES.map(t => ({
      id: t.id,
      title: t.title,
      description: t.description,
      category: t.category,
      content: t.content,
    })),
  });
});

export default router;
