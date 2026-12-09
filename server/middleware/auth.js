import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
if (!process.env.JWT_SECRET) console.warn('JWT_SECRET not set, using a dev secret');

export const signToken = (user) => jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

// sets req.user if there's a valid token. role checks happen in the services
export function readToken(req, res, next) {
  const header = req.headers.authorization || '';
  req.user = null;
  if (header.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(header.slice(7), JWT_SECRET);
    } catch {
      req.user = null;
    }
  }
  next();
}
