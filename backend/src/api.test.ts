import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { createDefaultInMemoryRepo } from './index.js';
import { signToken } from './auth/jwt.js';
import { CourseRepository } from './repositories/CourseRepository.js';

describe('API Integration, Authentication & Enrollment Validation', () => {
  let repo: CourseRepository;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    repo = createDefaultInMemoryRepo();
    app = createApp(repo);
  });

  const alexToken = signToken({
    studentId: 'stu-freshman-01',
    email: 'alex.chen@university.edu',
    name: 'Alex Chen',
  });

  const carlosToken = signToken({
    studentId: 'stu-senior-03',
    email: 'carlos.rodriguez@university.edu',
    name: 'Carlos Rodriguez',
  });

  describe('Authentication & Tenant Isolation (Non-Negotiable Rule 2)', () => {
    it('rejects unauthenticated requests to /me/progress with 401', async () => {
      const res = await request(app).get('/me/progress');
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Unauthorized');
    });

    it('rejects unauthenticated requests to /me/recommendations with 401', async () => {
      const res = await request(app).get('/me/recommendations');
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Unauthorized');
    });

    it('rejects unauthenticated requests to /me/enrollments with 401', async () => {
      const res = await request(app)
        .post('/me/enrollments')
        .send({ courseCode: 'CS101', semester: 'Spring 2025' });
      expect(res.status).toBe(401);
    });

    it('proves Tenant Isolation: Student A token returns Student A data, ignoring any body student_id injection', async () => {
      // Alex requests degree progress
      const alexRes = await request(app)
        .get('/me/progress')
        .set('Authorization', `Bearer ${alexToken}`);

      expect(alexRes.status).toBe(200);
      expect(alexRes.body.studentId).toBe('stu-freshman-01');
      expect(alexRes.body.totalCreditsEarned).toBe(0);

      // Carlos requests degree progress
      const carlosRes = await request(app)
        .get('/me/progress')
        .set('Authorization', `Bearer ${carlosToken}`);

      expect(carlosRes.status).toBe(200);
      expect(carlosRes.body.studentId).toBe('stu-senior-03');
      expect(carlosRes.body.totalCreditsEarned).toBe(95);

      // Malicious attempt: Alex tries to enroll on behalf of Carlos by injecting student_id into body
      const enrollRes = await request(app)
        .post('/me/enrollments')
        .set('Authorization', `Bearer ${alexToken}`)
        .send({
          student_id: 'stu-senior-03', // Adversarial injection attempt!
          studentId: 'stu-senior-03',
          courseCode: 'PHIL201',
          semester: 'Spring 2025',
        });

      expect(enrollRes.status).toBe(201);
      // Strictly enrolled Alex Chen (stu-freshman-01), NOT Carlos Rodriguez!
      expect(enrollRes.body.enrollment.studentId).toBe('stu-freshman-01');
    });
  });

  describe('Course Catalog API (GET /courses & GET /courses/:code)', () => {
    it('returns full course catalog list', async () => {
      const res = await request(app).get('/courses');
      expect(res.status).toBe(200);
      expect(res.body.count).toBeGreaterThanOrEqual(40);
      expect(res.body.courses).toBeInstanceOf(Array);
    });

    it('returns course details, prerequisites, and offerings for valid course', async () => {
      const res = await request(app).get('/courses/CS301');
      expect(res.status).toBe(200);
      expect(res.body.course.code).toBe('CS301');
      expect(res.body.course.name).toContain('Operating Systems');
      expect(res.body.prerequisites).toHaveLength(2); // CS201 and CS202
      expect(res.body.offerings.length).toBeGreaterThan(0);
    });

    it('returns 404 for non-existent course code', async () => {
      const res = await request(app).get('/courses/NONEXISTENT999');
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Not Found');
    });
  });

  describe('Enrollment Re-Validation (Non-Negotiable Rules 1 & 2)', () => {
    it('rejects enrollment when course prerequisites are not met', async () => {
      // Alex Chen (freshman) attempts to enroll directly in Operating Systems (CS301)
      const res = await request(app)
        .post('/me/enrollments')
        .set('Authorization', `Bearer ${alexToken}`)
        .send({
          courseCode: 'CS301',
          semester: 'Spring 2025',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Prerequisites Not Satisfied');
      expect(res.body.details.length).toBeGreaterThan(0);
      expect(res.body.missingPrerequisites).toBeDefined();
    });

    it('rejects enrollment when course is not offered in the requested semester', async () => {
      // CS491 is only offered in Spring, not Fall
      const res = await request(app)
        .post('/me/enrollments')
        .set('Authorization', `Bearer ${carlosToken}`)
        .send({
          courseCode: 'CS491',
          semester: 'Fall 2024',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Course Offering Unavailable');
    });

    it('rejects enrollment if student is already enrolled in that semester', async () => {
      // In seed data, Alex Chen is enrolled in CS101 for Fall 2024
      const res = await request(app)
        .post('/me/enrollments')
        .set('Authorization', `Bearer ${alexToken}`)
        .send({
          courseCode: 'CS101',
          semester: 'Fall 2024',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Duplicate Enrollment');
    });

    it('successfully enrolls student when all prerequisites, offerings, and criteria are satisfied', async () => {
      // Alex Chen enrolls in PHIL201 (Ethics in Technology) for Spring 2025 (no prerequisites, offered Spring 2025)
      const res = await request(app)
        .post('/me/enrollments')
        .set('Authorization', `Bearer ${alexToken}`)
        .send({
          courseCode: 'PHIL201',
          semester: 'Spring 2025',
        });

      expect(res.status).toBe(201);
      expect(res.body.message).toContain('Successfully enrolled');
      expect(res.body.enrollment.status).toBe('ENROLLED');
      expect(res.body.enrollment.courseId).toBe('course-phil201');
      expect(res.body.enrollment.studentId).toBe('stu-freshman-01');

      // Verify that the enrollment now appears in Alex's updated records
      const studentEnrollments = await repo.getStudentEnrollments('stu-freshman-01');
      const newlyEnrolled = studentEnrollments.find(
        (e) => e.courseId === 'course-phil201' && e.semester === 'Spring 2025'
      );
      expect(newlyEnrolled).toBeDefined();
    });
  });

  describe('Auth Routes (POST /auth/login & GET /auth/personas)', () => {
    it('authenticates a student by email and issues a valid token', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'alex.chen@university.edu' });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.student.id).toBe('stu-freshman-01');
    });

    it('returns 404 when authenticating with unknown email', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'nobody@nowhere.edu' });

      expect(res.status).toBe(404);
    });

    it('lists personas with pre-generated tokens for testing', async () => {
      const res = await request(app).get('/auth/personas');
      expect(res.status).toBe(200);
      expect(res.body.personas).toHaveLength(6);
      expect(res.body.personas[0]!.token).toBeDefined();
    });
  });
});
