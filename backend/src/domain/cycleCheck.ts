export interface PrerequisiteEdge {
  courseCode: string;
  prerequisiteCourseCode: string;
}

export interface CycleCheckResult {
  hasCycle: boolean;
  cyclePath?: string[];
  message?: string;
}

/**
 * Validates that there are no circular dependencies in course prerequisites.
 * Pure TypeScript implementation (no DB or external dependencies).
 * Uses Depth-First Search with 3-color cycle detection.
 *
 * @param edges List of prerequisite pairs { courseCode, prerequisiteCourseCode }
 * @returns CycleCheckResult indicating whether a cycle exists and the cycle path if found
 */
export function checkPrerequisiteCycles(edges: PrerequisiteEdge[]): CycleCheckResult {
  // Build adjacency list: course -> list of prerequisite courses it depends on
  const adj = new Map<string, string[]>();
  const allNodes = new Set<string>();

  for (const edge of edges) {
    allNodes.add(edge.courseCode);
    allNodes.add(edge.prerequisiteCourseCode);

    const neighbors = adj.get(edge.courseCode) || [];
    neighbors.push(edge.prerequisiteCourseCode);
    adj.set(edge.courseCode, neighbors);
  }

  const enum State {
    UNVISITED,
    VISITING,
    VISITED,
  }

  const state = new Map<string, State>();
  for (const node of allNodes) {
    state.set(node, State.UNVISITED);
  }

  const parent = new Map<string, string | null>();

  for (const node of allNodes) {
    if (state.get(node) === State.UNVISITED) {
      const cyclePath: string[] = [];
      const hasCycle = dfs(node, adj, state, parent, cyclePath);

      if (hasCycle) {
        return {
          hasCycle: true,
          cyclePath,
          message: `Prerequisite cycle detected: ${cyclePath.join(' -> ')}`,
        };
      }
    }
  }

  return {
    hasCycle: false,
    message: 'No prerequisite cycles detected. Prerequisite graph is a valid DAG.',
  };
}

function dfs(
  current: string,
  adj: Map<string, string[]>,
  state: Map<string, 0 | 1 | 2>,
  parent: Map<string, string | null>,
  cyclePath: string[]
): boolean {
  state.set(current, 1); // VISITING (gray)

  const neighbors = adj.get(current) || [];
  for (const next of neighbors) {
    if (state.get(next) === 1) {
      // Found back-edge to a node currently on the recursion stack!
      cyclePath.push(next);
      let curr: string | null = current;
      while (curr && curr !== next) {
        cyclePath.push(curr);
        curr = parent.get(curr) || null;
      }
      cyclePath.push(next);
      cyclePath.reverse();
      return true;
    }

    if (state.get(next) === 0) {
      parent.set(next, current);
      if (dfs(next, adj, state, parent, cyclePath)) {
        return true;
      }
    }
  }

  state.set(current, 2); // VISITED (black)
  return false;
}
