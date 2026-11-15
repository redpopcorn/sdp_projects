/**
 * documentBuilder.ts
 * Builds plain-text DocumentChunkItems from seed data and policy .md files.
 * No DB or LLM imports — pure TypeScript.
 */

import { readFileSync, readdirSync } from 'fs';
import { join, basename } from 'path';
import { DocumentChunkItem } from './types.js';
import { seedCourses, seedPrerequisites, seedRequirements } from '../db/seedData.js';

// ─── Course Chunks ───────────────────────────────────────────────────────────

export function buildCourseChunks(): DocumentChunkItem[] {
  const prereqsByCode = new Map<string, Array<{ prereqCourseCode: string; groupId: number; minGrade: string; isCorequisite: boolean }>>();
  for (const p of seedPrerequisites) {
    const list = prereqsByCode.get(p.courseCode) ?? [];
    list.push(p);
    prereqsByCode.set(p.courseCode, list);
  }

  return seedCourses.map((course) => {
    const prereqs = prereqsByCode.get(course.code) ?? [];

    // Build human-readable prerequisite description
    let prereqText = 'None.';
    if (prereqs.length > 0) {
      // Group by groupId → OR within group, AND across groups
      const groups = new Map<number, typeof prereqs>();
      for (const p of prereqs) {
        const g = groups.get(p.groupId) ?? [];
        g.push(p);
        groups.set(p.groupId, g);
      }

      const groupDescs = Array.from(groups.entries())
        .sort(([a], [b]) => a - b)
        .map(([, members]) => {
          const parts = members.map((m) => {
            const type = m.isCorequisite ? 'corequisite' : 'prerequisite';
            return `${m.prereqCourseCode} (min grade ${m.minGrade}, ${type})`;
          });
          return parts.length === 1 ? parts[0] : `(${parts.join(' OR ')})`;
        });

      prereqText = groupDescs.join(' AND ');
    }

    const content =
      `Course: ${course.code} - ${course.name} (${course.credits} credits, ${course.department}). ` +
      `${course.description ?? ''} ` +
      `Prerequisites: ${prereqText}`;

    return {
      id: `chunk-course-${course.code}`,
      docType: 'course',
      title: `${course.code}: ${course.name}`,
      content: content.trim(),
      metadata: {
        doc_type: 'course',
        course_code: course.code,
        program_id: 'prog-cs-bs-2024',
        catalog_year: '2024-2025',
        title: `${course.code}: ${course.name}`,
        credits: course.credits,
        tags: [course.department ?? 'Unknown', course.code],
      },
      indexedAt: new Date().toISOString(),
    } satisfies DocumentChunkItem;
  });
}

// ─── Requirement Chunks ───────────────────────────────────────────────────────

export function buildRequirementChunks(): DocumentChunkItem[] {
  return seedRequirements.map(({ requirement, courseCodes }) => {
    const content =
      `Degree Requirement: ${requirement.name} (category: ${requirement.category}). ` +
      `${requirement.description ?? ''} ` +
      `Required credits: ${requirement.requiredCredits}. ` +
      `Minimum courses to complete: ${requirement.minCourses ?? 'N/A'}. ` +
      `Courses in this bucket: ${courseCodes.join(', ')}.`;

    return {
      id: `chunk-req-${requirement.id}`,
      docType: 'requirement',
      title: requirement.name,
      content: content.trim(),
      metadata: {
        doc_type: 'requirement',
        program_id: requirement.programId,
        catalog_year: '2024-2025',
        title: requirement.name,
        category: requirement.category,
        credits: requirement.requiredCredits,
        tags: ['requirement', requirement.category, requirement.id],
      },
      indexedAt: new Date().toISOString(),
    } satisfies DocumentChunkItem;
  });
}

// ─── Policy Chunks ────────────────────────────────────────────────────────────

export function buildPolicyChunks(policiesDir?: string): DocumentChunkItem[] {
  const dir = policiesDir ?? join(new URL('.', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'), 'policies');
  const chunks: DocumentChunkItem[] = [];

  let files: string[];
  try {
    files = readdirSync(dir).filter((f) => f.endsWith('.md'));
  } catch {
    return [];
  }

  for (const file of files.sort()) {
    const fileBase = basename(file, '.md');
    const raw = readFileSync(join(dir, file), 'utf-8');

    // Split by ## headings (keeping heading text)
    const sections = raw.split(/(?=^## )/m).filter((s) => s.trim().length > 0);

    sections.forEach((section, idx) => {
      const lines = section.trim().split('\n');
      // First line may be ## heading or the file # heading
      const headingLine = lines[0] ?? '';
      const title = headingLine.replace(/^#{1,3}\s*/, '').trim() || fileBase;
      const content = `Policy Document: ${title}. ${section.trim()}`;

      chunks.push({
        id: `chunk-policy-${fileBase}-${idx}`,
        docType: 'policy',
        title,
        content,
        metadata: {
          doc_type: 'policy',
          title,
          tags: ['policy', fileBase],
        },
        indexedAt: new Date().toISOString(),
      });
    });
  }

  return chunks;
}
