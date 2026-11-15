import { describe, it, expect } from 'vitest';
import { checkPrerequisiteCycles, PrerequisiteEdge } from './cycleCheck.js';

describe('Prerequisite Cycle Detection (cycleCheck)', () => {
  it('identifies an acyclic linear prerequisite chain', () => {
    // CS301 -> CS201 -> CS101
    const edges: PrerequisiteEdge[] = [
      { courseCode: 'CS301', prerequisiteCourseCode: 'CS201' },
      { courseCode: 'CS201', prerequisiteCourseCode: 'CS101' },
    ];
    const result = checkPrerequisiteCycles(edges);
    expect(result.hasCycle).toBe(false);
  });

  it('identifies a diamond DAG as valid and acyclic', () => {
    // CS401 requires both CS301 and CS302, both of which require CS201
    const edges: PrerequisiteEdge[] = [
      { courseCode: 'CS401', prerequisiteCourseCode: 'CS301' },
      { courseCode: 'CS401', prerequisiteCourseCode: 'CS302' },
      { courseCode: 'CS301', prerequisiteCourseCode: 'CS201' },
      { courseCode: 'CS302', prerequisiteCourseCode: 'CS201' },
      { courseCode: 'CS201', prerequisiteCourseCode: 'CS101' },
    ];
    const result = checkPrerequisiteCycles(edges);
    expect(result.hasCycle).toBe(false);
  });

  it('detects a direct 2-node cycle (A -> B -> A)', () => {
    const edges: PrerequisiteEdge[] = [
      { courseCode: 'CS101', prerequisiteCourseCode: 'CS102' },
      { courseCode: 'CS102', prerequisiteCourseCode: 'CS101' },
    ];
    const result = checkPrerequisiteCycles(edges);
    expect(result.hasCycle).toBe(true);
    expect(result.cyclePath).toBeDefined();
    expect(result.cyclePath).toContain('CS101');
    expect(result.cyclePath).toContain('CS102');
  });

  it('detects a multi-node indirect cycle (A -> B -> C -> A)', () => {
    const edges: PrerequisiteEdge[] = [
      { courseCode: 'CS301', prerequisiteCourseCode: 'CS201' },
      { courseCode: 'CS201', prerequisiteCourseCode: 'CS101' },
      { courseCode: 'CS101', prerequisiteCourseCode: 'CS301' },
    ];
    const result = checkPrerequisiteCycles(edges);
    expect(result.hasCycle).toBe(true);
    expect(result.cyclePath).toEqual(['CS301', 'CS201', 'CS101', 'CS301']);
  });

  it('detects self-referential prerequisite (A -> A)', () => {
    const edges: PrerequisiteEdge[] = [
      { courseCode: 'CS101', prerequisiteCourseCode: 'CS101' },
    ];
    const result = checkPrerequisiteCycles(edges);
    expect(result.hasCycle).toBe(true);
    expect(result.cyclePath).toEqual(['CS101', 'CS101']);
  });

  it('handles empty edge set gracefully', () => {
    const result = checkPrerequisiteCycles([]);
    expect(result.hasCycle).toBe(false);
  });

  it('validates that production curriculum seed data has zero prerequisite cycles', async () => {
    const { seedPrerequisites } = await import('../db/seedData.js');
    const edges: PrerequisiteEdge[] = seedPrerequisites.map((p) => ({
      courseCode: p.courseCode,
      prerequisiteCourseCode: p.prereqCourseCode,
    }));

    const result = checkPrerequisiteCycles(edges);
    expect(result.hasCycle).toBe(false);
    expect(result.message).toContain('No prerequisite cycles detected');
  });
});
