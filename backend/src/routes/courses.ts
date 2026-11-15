import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { CourseRepository } from '../repositories/CourseRepository.js';

const codeParamSchema = z.object({
  code: z
    .string()
    .min(2, 'Valid course code required')
    .transform((val) => val.trim().toUpperCase()),
});

export function createCoursesRouter(courseRepo: CourseRepository): Router {
  const router = Router();

  // GET /courses - Retrieve full course catalog
  router.get('/', async (_req: Request, res: Response) => {
    try {
      const courses = await courseRepo.getAllCourses();
      res.json({ count: courses.length, courses });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      res.status(500).json({ error: 'Internal Server Error', message });
    }
  });

  // GET /courses/:code - Retrieve course details, prerequisites, and offerings
  router.get('/:code', async (req: Request, res: Response) => {
    const parseResult = codeParamSchema.safeParse(req.params);
    if (!parseResult.success) {
      res.status(400).json({
        error: 'Validation Error',
        details: parseResult.error.format(),
      });
      return;
    }

    const { code } = parseResult.data;

    try {
      const course = await courseRepo.getCourseByCode(code);
      if (!course) {
        res.status(404).json({
          error: 'Not Found',
          message: `Course with code ${code} does not exist in catalog.`,
        });
        return;
      }

      const allCourses = await courseRepo.getAllCourses();
      const courseLookup = new Map(allCourses.map((c) => [c.id, c]));

      const rawPrereqs = await courseRepo.getPrerequisitesForCourse(course.id);
      const prerequisites = rawPrereqs.map((p) => {
        const prereqCourse = courseLookup.get(p.prerequisiteCourseId);
        return {
          groupId: p.groupId,
          minGrade: p.minGrade,
          isCorequisite: p.isCorequisite,
          prerequisiteCourse: prereqCourse
            ? {
                id: prereqCourse.id,
                code: prereqCourse.code,
                name: prereqCourse.name,
                credits: prereqCourse.credits,
              }
            : null,
        };
      });

      // Fetch offerings across all terms for this course
      const terms = ['Fall 2024', 'Spring 2025', 'Fall 2025', 'Spring 2026'];
      const offerings = [];
      for (const term of terms) {
        const termOfferings = await courseRepo.getCourseOfferings(term);
        const matching = termOfferings.filter((o) => o.courseId === course.id);
        offerings.push(...matching);
      }

      res.json({
        course,
        prerequisites,
        offerings,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      res.status(500).json({ error: 'Internal Server Error', message });
    }
  });

  return router;
}
