import express from 'express';

export function createFlowApp(userId = 7) {
  const app = express();
  app.use(express.json());
  const authenticate: express.RequestHandler = (req, _res, next) => {
    req.auth = { userId };
    next();
  };
  return { app, authenticate };
}
