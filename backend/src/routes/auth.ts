import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { CourseRepository } from '../repositories/CourseRepository.js';
import { signToken } from '../auth/jwt.js';

const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
});

export function createAuthRouter(courseRepo: CourseRepository): Router {
  const router = Router();

  // POST /auth/login - Obtain authenticated JWT token by student email
  router.post('/login', async (req: Request, res: Response) => {
    const parseResult = loginSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        error: 'Validation Error',
        details: parseResult.error.format(),
      });
      return;
    }

    const { email } = parseResult.data;
    // Find student across all students in repo
    const studentsList = [
      'stu-freshman-01',
      'stu-mid-02',
      'stu-senior-03',
      'stu-offtrack-04',
      'stu-failed-05',
      'stu-transfer-06',
    ];

    let matchedStudent = null;
    for (const sId of studentsList) {
      const student = await courseRepo.getStudent(sId);
      if (student && student.email.toLowerCase() === email.toLowerCase()) {
        matchedStudent = student;
        break;
      }
    }

    if (!matchedStudent) {
      res.status(404).json({
        error: 'Not Found',
        message: `No student found with email: ${email}`,
      });
      return;
    }

    const token = signToken({
      studentId: matchedStudent.id,
      email: matchedStudent.email,
      name: matchedStudent.name,
    });

    res.json({
      token,
      student: matchedStudent,
      message: 'Authentication successful.',
    });
  });

  // GET /auth/personas - Lists available test student personas with pre-generated tokens
  router.get('/personas', async (_req: Request, res: Response) => {
    const studentIds = [
      'stu-freshman-01',
      'stu-mid-02',
      'stu-senior-03',
      'stu-offtrack-04',
      'stu-failed-05',
      'stu-transfer-06',
    ];

    const personas = [];
    for (const id of studentIds) {
      const student = await courseRepo.getStudent(id);
      if (student) {
        const token = signToken({
          studentId: student.id,
          email: student.email,
          name: student.name,
        });
        personas.push({
          ...student,
          token,
        });
      }
    }

    res.json({ personas });
  });

  return router;
}
