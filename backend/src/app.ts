import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import { CourseRepository } from './repositories/CourseRepository.js';
import { createAuthRouter } from './routes/auth.js';
import { createMeRouter } from './routes/me.js';
import { createCoursesRouter } from './routes/courses.js';

export function createApp(courseRepo: CourseRepository): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Health check
  app.get('/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'backend',
      timestamp: new Date().toISOString(),
    });
  });

  // Mount subsystem routes
  app.use('/auth', createAuthRouter(courseRepo));
  app.use('/me', createMeRouter(courseRepo));
  app.use('/courses', createCoursesRouter(courseRepo));

  // 404 handler
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not Found', message: 'Requested endpoint does not exist.' });
  });

  return app;
}
