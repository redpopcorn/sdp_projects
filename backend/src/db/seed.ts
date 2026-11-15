import { db, rwPool } from './index.js';
import * as schema from './schema.js';
import {
  seedProgram,
  seedCourses,
  seedPrerequisites,
  seedRequirements,
  generateOfferings,
  seedStudents,
  seedEnrollments,
  courseMap,
} from './seedData.js';
import { checkPrerequisiteCycles, PrerequisiteEdge } from '../domain/cycleCheck.js';
import { sql } from 'drizzle-orm';
import { fileURLToPath } from 'url';

export async function runSeed() {
  console.log('[Seed] Starting database seed process...');

  // 1. Mandatory Pre-seed Verification: Cycle Check
  const prerequisiteEdges: PrerequisiteEdge[] = seedPrerequisites.map((p) => ({
    courseCode: p.courseCode,
    prerequisiteCourseCode: p.prereqCourseCode,
  }));

  const cycleResult = checkPrerequisiteCycles(prerequisiteEdges);
  if (cycleResult.hasCycle) {
    throw new Error(
      `[Seed ABORTED] Circular prerequisite dependency detected: ${cycleResult.cyclePath?.join(' -> ')}`
    );
  }
  console.log('[Seed] ✓ Prerequisite cycle check passed (valid DAG).');

  // Test DB connection
  const client = await rwPool.connect();
  client.release();

  // 2. Clear existing data safely
  console.log('[Seed] Cleaning existing tables...');
  await db.execute(sql`
    TRUNCATE TABLE
      enrollments,
      chat_messages,
      chat_sessions,
      document_chunks,
      course_offerings,
      program_requirement_courses,
      program_requirements,
      prerequisites,
      courses,
      students,
      programs
    CASCADE;
  `);

  // 3. Insert Program
  console.log(`[Seed] Inserting program: ${seedProgram.name}`);
  await db.insert(schema.programs).values(seedProgram);

  // 4. Insert Courses
  console.log(`[Seed] Inserting ${seedCourses.length} courses...`);
  await db.insert(schema.courses).values(seedCourses);

  // 5. Insert Prerequisites
  console.log(`[Seed] Inserting ${seedPrerequisites.length} prerequisite rules...`);
  const prereqRows = seedPrerequisites.map((p) => {
    const courseId = courseMap.get(p.courseCode);
    const prerequisiteCourseId = courseMap.get(p.prereqCourseCode);
    if (!courseId || !prerequisiteCourseId) {
      throw new Error(`Invalid course code in prerequisite: ${p.courseCode} -> ${p.prereqCourseCode}`);
    }
    return {
      courseId,
      prerequisiteCourseId,
      groupId: p.groupId,
      minGrade: p.minGrade,
      isCorequisite: p.isCorequisite,
    };
  });
  await db.insert(schema.prerequisites).values(prereqRows);

  // 6. Insert Program Requirements & Course Mappings
  console.log(`[Seed] Inserting ${seedRequirements.length} program requirement buckets...`);
  for (const { requirement, courseCodes } of seedRequirements) {
    await db.insert(schema.programRequirements).values(requirement);

    const mappingRows = courseCodes.map((code) => {
      const courseId = courseMap.get(code);
      if (!courseId) {
        throw new Error(`Invalid course code in requirement ${requirement.id}: ${code}`);
      }
      return {
        requirementId: requirement.id,
        courseId,
      };
    });
    await db.insert(schema.programRequirementCourses).values(mappingRows);
  }

  // 7. Insert Course Offerings
  const offerings = generateOfferings();
  console.log(`[Seed] Inserting ${offerings.length} course offerings across terms...`);
  await db.insert(schema.courseOfferings).values(offerings);

  // 8. Insert Students
  console.log(`[Seed] Inserting ${seedStudents.length} student personas...`);
  await db.insert(schema.students).values(seedStudents);

  // 9. Insert Enrollments
  console.log(`[Seed] Inserting ${seedEnrollments.length} enrollment history records...`);
  await db.insert(schema.enrollments).values(seedEnrollments);

  console.log('[Seed] ✓ Database seeding completed successfully.');
  return {
    programs: 1,
    courses: seedCourses.length,
    prerequisites: prereqRows.length,
    requirements: seedRequirements.length,
    offerings: offerings.length,
    students: seedStudents.length,
    enrollments: seedEnrollments.length,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runSeed()
    .then(async (summary) => {
      console.log('[Seed] Summary of records seeded:', JSON.stringify(summary, null, 2));
      await rwPool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[Seed] Seeding failed:', err.message);
      await rwPool.end();
      process.exit(1);
    });
}
