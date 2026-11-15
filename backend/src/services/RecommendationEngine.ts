import { CourseRepository } from '../repositories/CourseRepository.js';
import { getEligibleCourses } from '../domain/eligibility.js';
import { calculateUnlockValues, rankCourses } from '../domain/ranking.js';
import { RankedCourse } from '../domain/types.js';

export class RecommendationEngine {
  constructor(private readonly courseRepo: CourseRepository) {}

  /**
   * Deterministically generates and ranks course recommendations for an authenticated student in a given term.
   * Pure deterministic rules engine — zero LLM calls.
   */
  async getRecommendations(studentId: string, term: string): Promise<RankedCourse[]> {
    const student = await this.courseRepo.getStudent(studentId);
    if (!student) {
      throw new Error(`Student not found with ID: ${studentId}`);
    }

    const [allCourses, offerings, allPrereqs, requirements, enrollments] =
      await Promise.all([
        this.courseRepo.getAllCourses(),
        this.courseRepo.getCourseOfferings(term),
        this.courseRepo.getPrerequisites(),
        this.courseRepo.getProgramRequirements(student.programId),
        this.courseRepo.getStudentEnrollments(studentId),
      ]);

    // 1. Filter courses student is eligible to take this term
    const eligibleCourses = getEligibleCourses(
      student,
      term,
      allCourses,
      offerings,
      allPrereqs,
      enrollments
    );

    // 2. Calculate DAG unlock values
    const unlockValues = calculateUnlockValues(allCourses, allPrereqs);

    // 3. Rank eligible courses
    return rankCourses(eligibleCourses, requirements, unlockValues);
  }
}
