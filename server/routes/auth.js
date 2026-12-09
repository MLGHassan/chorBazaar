import { Router } from 'express';
import { handle } from '../middleware/handle.js';
import { signToken } from '../middleware/auth.js';

export default function authRoutes(svc) {
  const router = Router();

  router.post('/auth/register', handle(async (req) => {
    const user = await svc.register(req.body);
    return { user, token: signToken(user) };
  }));

  router.post('/auth/login', handle(async (req) => {
    const user = await svc.login(req.body);
    return { user, token: signToken(user) };
  }));

  router.get('/auth/me', handle((req) => svc.me(req.user)));
  router.patch('/users/me', handle((req) => svc.updateProfile(req.user, req.body)));

  router.get('/sellers', handle(() => svc.listSellers()));
  router.get('/sellers/:id', handle((req) => svc.getSeller(req.params.id)));

  return router;
}
