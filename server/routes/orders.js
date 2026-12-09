import { Router } from 'express';
import { handle } from '../middleware/handle.js';

export default function orderRoutes(svc) {
  const router = Router();

  router.get('/', handle((req) => svc.myOrders(req.user)));
  router.post('/', handle((req) => svc.placeOrder(req.user, req.body)));
  router.get('/:id', handle((req) => svc.getOrder(req.user, req.params.id)));
  router.patch('/:id/status', handle((req) => svc.updateOrderStatus(req.user, req.params.id, req.body.status)));

  // wip photo timeline
  router.post('/:id/wip', handle((req) => svc.addWip(req.user, req.params.id, req.body)));
  router.delete('/:id/wip/:wipId', handle((req) => svc.removeWip(req.user, req.params.id, req.params.wipId)));
  router.post('/:id/wip/:wipId/heart', handle((req) => svc.heartWip(req.user, req.params.id, req.params.wipId)));

  return router;
}
