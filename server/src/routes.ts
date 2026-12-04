import type { Database } from './database.js';
import type { Router } from 'express';
import Home from './controllers/Home.js';
import Records from './controllers/Records.js';
import Requests from './controllers/Requests.js';
import Users from './controllers/Users.js';
import { requestLock } from './middleware/requestLock.js';

const initRoutes = (app: Router, prisma: Database) => {
  app.get('/', (_req, res) =>
    res.status(200).send({
      message: 'server is running!',
    }),
  );

  app.post('/user/authenticate', Users.authenticate(prisma));
  app.post('/user/reset-password', Users.resetPassword(prisma));
  app.post('/user/send-password-reset-mail', Users.sendPasswordResetEmail(prisma));
  app.post('/user/reset-code-check', Users.checkResetCodeValidity(prisma));
  app.use(requestLock(prisma));

  // Home
  app.get('/home/stats', Home.stats(prisma));

  // User
  app.post('/user/list', Users.list(prisma));
  app.get('/user/all/csv', Users.getAllAsCsv(prisma));
  app.put('/user', Users.insert(prisma));
  app.post('/user/:id/get', Users.get(prisma));
  app.post('/user/table', Users.table(prisma));
  app.post('/user/:id/update', Users.update(prisma));
  app.delete('/user/:id', Users.delete(prisma));
  app.post('/user/:id/change-password', Users.changePassword(prisma));

  // Record
  app.post('/record/list', Records.list(prisma));
  app.get('/record/all/csv', Records.getAllAsCsv(prisma));
  app.put('/record', Records.insert(prisma));
  app.post('/record/:id/get', Records.get(prisma));
  app.post('/record/table', Records.table(prisma));
  app.post('/record/:id/update', Records.update(prisma));
  app.delete('/record/:id', Records.delete(prisma));

  // Request
  app.post('/request/list', Requests.list(prisma));
  app.get('/request/all/csv', Requests.getAllAsCsv(prisma));
  app.put('/request', Requests.insert(prisma));
  app.post('/request/:id/get', Requests.get(prisma));
  app.post('/request/table', Requests.table(prisma));
  app.post('/request/:id/update', Requests.update(prisma));
  app.delete('/request/:id', Requests.delete(prisma));
};

export default initRoutes;
