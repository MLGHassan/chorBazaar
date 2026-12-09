import { Router } from 'express';
import { handle } from '../middleware/handle.js';

export default function adminRoutes(svc) {
  const router = Router();

  router.get('/overview', handle((req) => svc.adminOverview(req.user)));
  router.delete('/users/:id', handle((req) => svc.removeUser(req.user, req.params.id)));

  return router;
}
