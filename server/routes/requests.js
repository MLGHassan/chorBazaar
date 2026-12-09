import { Router } from 'express';
import { handle } from '../middleware/handle.js';

// custom requests (wishing well) and seller bids
export default function requestRoutes(svc) {
  const router = Router();

  router.get('/requests', handle((req) => svc.listRequests({ ...req.query, mine: req.query.mine === '1', actor: req.user })));
  router.get('/requests/:id', handle((req) => svc.getRequest(req.params.id)));
  router.post('/requests', handle((req) => svc.createRequest(req.user, req.body)));
  router.post('/requests/:id/cancel', handle((req) => svc.cancelRequest(req.user, req.params.id)));
  router.post('/requests/:id/bids', handle((req) => svc.placeBid(req.user, req.params.id, req.body)));

  router.delete('/bids/:id', handle((req) => svc.withdrawBid(req.user, req.params.id)));
  router.post('/bids/:id/accept', handle((req) => svc.acceptBid(req.user, req.params.id, req.body)));

  return router;
}
