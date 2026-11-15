import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { CourseRepository } from '../repositories/CourseRepository.js';
import { ProgressTracker } from '../services/ProgressTracker.js';
import { RecommendationEngine } from '../services/RecommendationEngine.js';
import { requireAuth } from '../auth/jwt.js';
import { checkPrerequisites } from '../domain/prerequisites.js';
import { satisfiesMinGrade } from '../domain/grades.js';
import { DomainCourse, DomainEnrollment } from '../domain/types.js';

const enrollmentSchema = z.object({
  courseCode: z
    .string()
    .min(2, 'Course code is required')
    .transform((val) => val.trim().toUpperCase()),
  semester: z.string().min(4, 'Valid semester name is required'),
});

export function createMeRouter(courseRepo: CourseRepository): Router {
  const router = Router();
  const progressTracker = new ProgressTracker(courseRepo);
  const recommendationEngine = new RecommendationEngine(courseRepo);

  // Apply authentication to all /me/* routes (Non-Negotiable Rule 2)
  router.use(requireAuth);

  // GET /me/progress - Degree audit for the authenticated student
  router.get('/progress', async (req: Request, res: Response) => {
    try {
      const studentId = req.studentId!;
      const audit = await progressTracker.getDegreeProgress(studentId);
      res.json(audit);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      res.status(500).json({ error: 'Internal Server Error', message });
    }
  });

  // GET /me/recommendations - Deterministic recommendations for specified or current semester
  router.get('/recommendations', async (req: Request, res: Response) => {
    try {
      const studentId = req.studentId!;
      const student = await courseRepo.getStudent(studentId);
      if (!student) {
        res.status(404).json({ error: 'Not Found', message: 'Student record not found.' });
        return;
      }

      const term =
        typeof req.query.semester === 'string' && req.query.semester.trim()
          ? req.query.semester.trim()
          : student.currentSemester;

      const recommendations = await recommendationEngine.getRecommendations(studentId, term);
      res.json({
        studentId,
        semester: term,
        count: recommendations.length,
        recommendations,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      res.status(500).json({ error: 'Internal Server Error', message });
    }
  });

  // POST /me/enrollments - Validated registration endpoint (Non-Negotiable Rules 1 & 2)
  router.post('/enrollments', async (req: Request, res: Response) => {
    const parseResult = enrollmentSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        error: 'Validation Error',
        details: parseResult.error.format(),
      });
      return;
    }

    const { courseCode, semester } = parseResult.data;
    const studentId = req.studentId!; // Strict token extraction

    try {
      // 1. Verify student exists
      const student = await courseRepo.getStudent(studentId);
      if (!student) {
        res.status(404).json({ error: 'Not Found', message: 'Student record not found.' });
        return;
      }

      // 2. Verify target course exists
      const course = await courseRepo.getCourseByCode(courseCode);
      if (!course) {
        res.status(404).json({
          error: 'Not Found',
          message: `Course with code ${courseCode} does not exist in curriculum catalog.`,
        });
        return;
      }

      // 3. Verify course is actively offered in target semester
      const offerings = await courseRepo.getCourseOfferings(semester);
      const offering = offerings.find(
        (o) => o.courseId === course.id && o.status === 'OPEN'
      );
      if (!offering) {
        res.status(400).json({
          error: 'Course Offering Unavailable',
          message: `${courseCode} is not offered in ${semester} or registration is closed.`,
        });
        return;
      }

      // 4. Fetch student enrollment history
      const studentEnrollments = await courseRepo.getStudentEnrollments(studentId);

      // 5. Verify student has not already passed this course with satisfactory grade
      const alreadyPassed = studentEnrollments.some(
        (e) =>
          e.courseId === course.id &&
          (e.status === 'COMPLETED' || e.status === 'TRANSFER') &&
          satisfiesMinGrade(e.grade, 'C')
      );
      if (alreadyPassed) {
        res.status(400).json({
          error: 'Already Completed',
          message: `Student has already completed ${courseCode} with a passing grade (C or higher).`,
        });
        return;
      }

      // 6. Verify student is not already registered for this course in the same semester
      const alreadyRegistered = studentEnrollments.some(
        (e) =>
          e.courseId === course.id &&
          e.semester === semester &&
          e.status === 'ENROLLED'
      );
      if (alreadyRegistered) {
        res.status(400).json({
          error: 'Duplicate Enrollment',
          message: `Student is already enrolled in ${courseCode} for ${semester}.`,
        });
        return;
      }

      // 7. Server-side prerequisite re-validation
      const allCourses = await courseRepo.getAllCourses();
      const courseLookup = new Map<string, DomainCourse>(
        allCourses.map((c) => [c.id, c])
      );
      const coursePrereqs = await courseRepo.getPrerequisitesForCourse(course.id);

      const prereqCheck = checkPrerequisites(
        course,
        coursePrereqs,
        studentEnrollments,
        courseLookup
      );

      if (!prereqCheck.satisfied) {
        res.status(400).json({
          error: 'Prerequisites Not Satisfied',
          message: `Prerequisite requirements for ${courseCode} have not been fulfilled.`,
          details: prereqCheck.reasons,
          missingPrerequisites: prereqCheck.missingPrerequisites,
        });
        return;
      }

      // 8. Checks passed -> create official enrollment record
      const newEnrollment: DomainEnrollment = {
        id: `enr-${studentId.replace('stu-', '')}-${courseCode.toLowerCase()}-${Date.now()}`,
        studentId,
        courseId: course.id,
        semester,
        status: 'ENROLLED',
        grade: null,
        creditsEarned: 0,
      };

      const savedEnrollment = await courseRepo.addEnrollment(newEnrollment);

      res.status(201).json({
        message: `Successfully enrolled in ${courseCode} for ${semester}.`,
        enrollment: savedEnrollment,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      res.status(500).json({ error: 'Internal Server Error', message });
    }
  });

  return router;
}
