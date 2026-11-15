import { describe, it, expect } from 'vitest';
import {
  seedProgram,
  seedCourses,
  seedPrerequisites,
  seedRequirements,
  generateOfferings,
  seedStudents,
  seedEnrollments,
} from './seedData.js';
import { checkPrerequisiteCycles, PrerequisiteEdge } from '../domain/cycleCheck.js';

describe('Database Seed Data & Academic Integrity Validation', () => {
  const courseCodeSet = new Set(seedCourses.map((c) => c.code));
  const courseIdSet = new Set(seedCourses.map((c) => c.id));
  const studentIdSet = new Set(seedStudents.map((s) => s.id));

  it('validates the program structure for BS in Computer Science', () => {
    expect(seedProgram.id).toBe('prog-cs-bs-2024');
    expect(seedProgram.code).toBe('CS_BS');
    expect(seedProgram.totalCreditsRequired).toBe(120);
    expect(seedProgram.durationSemesters).toBe(8);
  });

  it('contains approximately 40 realistic courses with unique codes and IDs', () => {
    expect(seedCourses.length).toBeGreaterThanOrEqual(38);
    expect(seedCourses.length).toBeLessThanOrEqual(45);
    expect(courseCodeSet.size).toBe(seedCourses.length);
    expect(courseIdSet.size).toBe(seedCourses.length);

    for (const course of seedCourses) {
      expect(course.credits).toBeGreaterThanOrEqual(1);
      expect(course.department).toBeTruthy();
      expect(course.description).toBeTruthy();
    }
  });

  it('verifies that all prerequisite rules reference existing courses and form a valid DAG (no cycles)', () => {
    expect(seedPrerequisites.length).toBeGreaterThan(0);

    for (const prereq of seedPrerequisites) {
      expect(courseCodeSet.has(prereq.courseCode)).toBe(true);
      expect(courseCodeSet.has(prereq.prereqCourseCode)).toBe(true);
      expect(prereq.courseCode).not.toBe(prereq.prereqCourseCode);
    }

    const edges: PrerequisiteEdge[] = seedPrerequisites.map((p) => ({
      courseCode: p.courseCode,
      prerequisiteCourseCode: p.prereqCourseCode,
    }));
    const cycleResult = checkPrerequisiteCycles(edges);
    expect(cycleResult.hasCycle).toBe(false);
  });

  it('supports AND/OR prerequisite groups and corequisites', () => {
    // CS203 has an OR group (MATH101 or CS101 in group 1)
    const cs203Prereqs = seedPrerequisites.filter((p) => p.courseCode === 'CS203');
    expect(cs203Prereqs.length).toBe(2);
    expect(cs203Prereqs[0]!.groupId).toBe(cs203Prereqs[1]!.groupId); // Same group = OR

    // CS301 has an AND requirement across different groups (CS201 in group 1, CS202 in group 2)
    const cs301Prereqs = seedPrerequisites.filter((p) => p.courseCode === 'CS301');
    expect(cs301Prereqs.length).toBe(2);
    expect(cs301Prereqs[0]!.groupId).not.toBe(cs301Prereqs[1]!.groupId); // Different groups = AND

    // PHYS101 has MATH111 as a corequisite
    const phys101Prereq = seedPrerequisites.find((p) => p.courseCode === 'PHYS101');
    expect(phys101Prereq).toBeDefined();
    expect(phys101Prereq?.isCorequisite).toBe(true);
  });

  it('validates program requirements and "pick N of M" bucket rules', () => {
    expect(seedRequirements.length).toBe(4); // Core, Math/Sci, CS Electives, Gen Ed

    const electiveReq = seedRequirements.find((r) => r.requirement.category === 'MAJOR_ELECTIVE');
    expect(electiveReq).toBeDefined();
    expect(electiveReq?.requirement.minCourses).toBe(4);
    expect(electiveReq?.courseCodes.length).toBe(12); // Pick 4 of 12!

    for (const { requirement, courseCodes } of seedRequirements) {
      expect(requirement.programId).toBe(seedProgram.id);
      expect(requirement.requiredCredits).toBeGreaterThan(0);
      for (const code of courseCodes) {
        expect(courseCodeSet.has(code)).toBe(true);
      }
    }
  });

  it('generates course offerings across 4 semesters', () => {
    const offerings = generateOfferings();
    expect(offerings.length).toBeGreaterThan(50);
    for (const offering of offerings) {
      expect(courseIdSet.has(offering.courseId)).toBe(true);
      expect(offering.capacity).toBeGreaterThan(0);
    }
  });

  it('validates all 6 student personas covering diverse academic states', () => {
    expect(seedStudents.length).toBe(6);

    const ids = seedStudents.map((s) => s.id);
    expect(new Set(ids).size).toBe(6);

    // Verify key personas
    expect(ids).toContain('stu-freshman-01');
    expect(ids).toContain('stu-mid-02');
    expect(ids).toContain('stu-senior-03');
    expect(ids).toContain('stu-offtrack-04');
    expect(ids).toContain('stu-failed-05');
    expect(ids).toContain('stu-transfer-06');
  });

  it('validates enrollment records for academic consistency', () => {
    expect(seedEnrollments.length).toBeGreaterThan(30);

    for (const enr of seedEnrollments) {
      expect(studentIdSet.has(enr.studentId)).toBe(true);
      expect(courseIdSet.has(enr.courseId)).toBe(true);

      if (enr.status === 'ENROLLED') {
        expect(enr.grade).toBeNull();
        expect(enr.creditsEarned).toBe(0);
      } else if (enr.status === 'COMPLETED') {
        expect(enr.grade).toBeTruthy();
        expect(enr.creditsEarned).toBeGreaterThan(0);
      } else if (enr.status === 'FAILED') {
        expect(['F', 'D']).toContain(enr.grade);
        expect(enr.creditsEarned).toBe(0);
      } else if (enr.status === 'WITHDRAWN') {
        expect(enr.grade).toBe('W');
        expect(enr.creditsEarned).toBe(0);
      } else if (enr.status === 'TRANSFER') {
        expect(enr.grade).toBe('TR');
        expect(enr.creditsEarned).toBeGreaterThan(0);
      }
    }
  });
});
