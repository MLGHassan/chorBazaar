import { Router } from 'express';
import { handle } from '../middleware/handle.js';

export default function productRoutes(svc) {
  const router = Router();

  router.get('/', handle((req) => svc.listProducts(req.query)));
  router.get('/:id', handle((req) => svc.getProduct(req.params.id)));
  router.post('/', handle((req) => svc.createProduct(req.user, req.body)));
  router.patch('/:id', handle((req) => svc.updateProduct(req.user, req.params.id, req.body)));
  router.delete('/:id', handle((req) => svc.deleteProduct(req.user, req.params.id)));
  router.post('/:id/reviews', handle((req) => svc.addReview(req.user, req.params.id, req.body)));

  return router;
}
