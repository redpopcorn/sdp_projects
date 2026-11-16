/**
 * chat/llm.ts
 * LLM provider implementations:
 *  - OpenAILLMProvider: real OpenAI gpt-4o-mini calls
 *  - FakeLLMProvider: scripted responses for testing without an API key
 *
 * Non-Negotiable: Neither implementation imports or calls anything that
 * touches the Enrollment table.
 */

import { LLMMessage, LLMProvider } from './types.js';

// ─── OpenAI Provider ──────────────────────────────────────────────────────────

export class OpenAILLMProvider implements LLMProvider {
  private readonly apiKey: string;
  private readonly model: string;
  private readonly fallback: FakeLLMProvider;

  constructor(apiKey?: string, model = 'gpt-4o-mini') {
    this.apiKey = apiKey ?? process.env.OPENAI_API_KEY ?? '';
    this.model = model;
    this.fallback = new FakeLLMProvider();
  }

  async complete(messages: LLMMessage[]): Promise<string> {
    if (!this.apiKey || this.apiKey.startsWith('sk-placeholder')) {
      console.warn('[OpenAILLMProvider] No real API key — using FakeLLMProvider fallback.');
      return this.fallback.complete(messages);
    }

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          temperature: 0.1, // Low temp for factual academic advising
          max_tokens: 800,
        }),
      });

      if (!response.ok) {
        const err = await response.text();
        console.warn(`[OpenAILLMProvider] API error ${response.status}: ${err}. Using fallback.`);
        return this.fallback.complete(messages);
      }

      const data = (await response.json()) as {
        choices: Array<{ message: { content: string } }>;
      };
      return data.choices[0]?.message.content ?? '';
    } catch (err) {
      console.warn('[OpenAILLMProvider] Exception, using fallback:', err);
      return this.fallback.complete(messages);
    }
  }
}

// ─── Fake Provider ────────────────────────────────────────────────────────────

/**
 * Scripted fake LLM for unit/integration tests.
 * Looks at the last user message to pick a canned response.
 */
export class FakeLLMProvider implements LLMProvider {
  private responses: Array<{ pattern: RegExp; reply: string }> = [
    {
      pattern: /enroll|register me|sign me up/i,
      reply:
        "I can help you understand course requirements, but I cannot enroll you in any courses. " +
        "To enroll, please use the Enroll button on the dashboard. " +
        "[Source: University Registration Policy]",
    },
    {
      pattern: /prerequisite.*CS301|CS301.*prerequisite/i,
      reply:
        "CS301 (Systems Programming & Operating Systems) requires CS201 (Data Structures and Algorithms) " +
        "AND CS202 (Computer Organization & Assembly), each with a minimum grade of C. " +
        "[Source: chunk-course-CS301]",
    },
    {
      pattern: /gpa|grade point/i,
      reply:
        "GPA is calculated by dividing total quality points by total graded credit hours. " +
        "The minimum GPA for good academic standing is 2.00. " +
        "[Source: chunk-policy-grading_and_gpa-3]",
    },
    {
      pattern: /probation/i,
      reply:
        "Academic probation is triggered when your cumulative GPA falls below 2.00 at the end of a semester. " +
        "On probation, you may not register for more than 13 credits. " +
        "[Source: chunk-policy-academic_probation-2]",
    },
    {
      pattern: /graduation|graduate|degree requirement/i,
      reply:
        "To graduate with a BS in Computer Science you need 120 credits, a minimum cumulative GPA of 2.00, " +
        "completion of CS Core (46 cr), Math/Science Foundation (28 cr), CS Electives (12 cr), " +
        "General Education (15 cr), and both CS490 and CS491. " +
        "[Source: chunk-policy-graduation_clearance-1]",
    },
    {
      pattern: /elective|CS4[0-9]{2}/i,
      reply:
        "You need at least 4 upper-division CS electives (12 credits total) from the approved list: " +
        "CS410, CS411, CS412, CS415, CS420, CS421, CS425, CS430, CS431, CS435, CS440, CS450. " +
        "[Source: chunk-req-req-cs-electives]",
    },
    {
      pattern: /add.*drop|drop.*add|withdraw/i,
      reply:
        "The Add/Drop period covers the first 10 business days of the semester with no penalty. " +
        "After that, withdrawals result in a W grade (no GPA impact) through week 10. " +
        "[Source: chunk-policy-add_drop_deadlines-2]",
    },
  ];

  async complete(messages: LLMMessage[]): Promise<string> {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return "I don't have enough information to answer that based on the available context.";

    for (const { pattern, reply } of this.responses) {
      if (pattern.test(lastUser.content)) return reply;
    }

    return (
      "Based on the available context: I don't have specific information about that. " +
      "Please contact your academic advisor for personalized guidance."
    );
  }
}
