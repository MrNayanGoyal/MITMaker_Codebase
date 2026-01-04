import Constants from 'expo-constants';

// Get API key from environment variable
// For Expo, use EXPO_PUBLIC_DEEPSEEK_API_KEY in your .env file
// The EXPO_PUBLIC_ prefix makes it available in the client
const getApiKey = () => {
  // Try multiple ways to get the API key
  const apiKey = 
    process.env.EXPO_PUBLIC_DEEPSEEK_API_KEY || 
    Constants.expoConfig?.extra?.deepseekApiKey ||
    Constants.manifest?.extra?.deepseekApiKey;
  
  // Debug logging to help troubleshoot
  if (__DEV__) {
    console.log('=== DeepSeek API Key Debug ===');
    console.log('process.env.EXPO_PUBLIC_DEEPSEEK_API_KEY exists:', !!process.env.EXPO_PUBLIC_DEEPSEEK_API_KEY);
    console.log('Constants.expoConfig?.extra?.deepseekApiKey exists:', !!Constants.expoConfig?.extra?.deepseekApiKey);
    console.log('All process.env keys starting with EXPO_PUBLIC_:', 
      Object.keys(process.env).filter(key => key.startsWith('EXPO_PUBLIC_')));
  }
  
  if (!apiKey) {
    const errorMsg = 
      'DEEPSEEK_API_KEY not found.\n\n' +
      'Please ensure:\n' +
      '1. Create a .env file in the root directory (same level as package.json)\n' +
      '2. Add: EXPO_PUBLIC_DEEPSEEK_API_KEY=your_api_key_here\n' +
      '3. Restart the Expo dev server completely (stop and start again)\n' +
      '4. Make sure there are no spaces around the = sign\n' +
      '5. Make sure the variable name is exactly: EXPO_PUBLIC_DEEPSEEK_API_KEY';
    throw new Error(errorMsg);
  }
  
  return apiKey;
};

/**
 * Generates a single, actionable first step for a given task using DeepSeek API
 * @param taskDescription - The task the user wants to accomplish
 * @param timeLimit - Available time in minutes (5, 10, or 15)
 * @returns A single actionable first step
 */
export async function generateFirstStep(
  taskDescription: string,
  timeLimit: number
): Promise<string> {
  try {
    const apiKey = getApiKey();
    
    // Create time-specific guidance
    let timeGuidance = '';
    if (timeLimit === 5) {
      timeGuidance = `CRITICAL: You have ONLY 5 minutes. Generate a step that is SMALL and focused - just one small component that fills the time:
- Complete a single, small part of the task
- Do one focused action that takes the full 5 minutes
- Break down the task into its smallest meaningful component for this time

Examples:
- "do laundry" → "Sort all your clothes into whites, darks, and colors, then start the first load"
- "write an essay" → "Write the opening hook sentence and first paragraph introducing your main topic"
- "clean my room" → "Pick up and put away all items from your floor and bed"
- "study for exam" → "Read and take notes on the first chapter section, focusing on key concepts"`;
    } else if (timeLimit === 10) {
      timeGuidance = `CRITICAL: You have 10 minutes. Generate a step that is MODERATE in scope - a complete small section or multiple related actions:
- Complete a small but complete portion of the task
- Do 2-3 related actions that together fill 10 minutes
- Make meaningful progress on a specific component

Examples:
- "do laundry" → "Sort all clothes, start the first load in the washer, and set a timer"
- "write an essay" → "Write the complete introduction paragraph with your hook, context, and thesis statement"
- "clean my room" → "Pick up all items from floor and bed, then organize your desk and clear surfaces"
- "study for exam" → "Read the first chapter section, take detailed notes, and create flashcards for key terms"`;
    } else if (timeLimit === 15) {
      timeGuidance = `CRITICAL: You have 15 minutes. Generate a step that is MORE SUBSTANTIAL - multiple components or a larger section:
- Complete a larger portion with more depth
- Do multiple related actions that together fill 15 minutes
- Make significant progress on a specific part of the task

Examples:
- "do laundry" → "Sort all clothes, start the first load, fold and put away any clean clothes from the dryer, and prepare the next load"
- "write an essay" → "Write the introduction paragraph with hook and thesis, plus the first body paragraph with your main argument and supporting details"
- "clean my room" → "Pick up all items from floor and bed, organize your desk, clear all surfaces, and make your bed"
- "study for exam" → "Read the first chapter section, take detailed notes with examples, create flashcards, and review the previous chapter's key points"`;
    }

    const prompt = `You are a productivity coach helping someone overcome procrastination. Your job is to generate ONE single, actionable step that will realistically fill the ENTIRE ${timeLimit} minutes allocated.

Task: ${taskDescription}
Available time: ${timeLimit} minutes

${timeGuidance}

CRITICAL THINKING: Before generating the step, think about this task from a human's perspective:
- What would a person naturally do first for this task?
- Is this a simple task that might be completed in one step, or does it need multiple steps?
- Would breaking this down further actually help, or would it be unnecessary granularity?
- What's the most meaningful first action that creates real progress?

Generate ONLY ONE step that:
- Is concrete and immediately actionable (not planning, not research, not deciding)
- Works for ANY type of task - writing, chores, homework, personal work, creative projects, etc.
- Is REALISTIC and achievable within ${timeLimit} minutes - consider what a person can actually accomplish in this time for THIS SPECIFIC TASK
- Will take approximately ${timeLimit} minutes to complete (not trivial, but also not overwhelming)
- Creates MEANINGFUL progress - avoid breaking things down unnecessarily just to fill time
- Represents a logical first step a human would naturally take
- Is specific and clear with concrete actions
- Avoids trivial steps like "open a document", "write the title", "gather materials", or "think about it"
- Avoids overly ambitious steps that would be stressful or impossible in the time given
- Avoids unnecessary granularity - if the task is simple, don't over-complicate it

IMPORTANT: The step MUST be different based on the time limit. For 5 minutes, it should be smaller than for 10 minutes, and for 10 minutes it should be smaller than for 15 minutes. However, prioritize MEANING over granularity. A meaningful step that fills the time is better than breaking something down unnecessarily.

The step should feel achievable and motivating, not overwhelming. It should fill the time with actual work, but be realistic about what can be accomplished for this specific type of task.

Output ONLY the step itself, nothing else. No explanations, no numbering, just the actionable step.`;

    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 200,
      }),
    });

    if (!response.ok) {
      let errorMessage = `API request failed with status ${response.status}`;
      try {
        const errorData = await response.json();
        console.error('DeepSeek API Error:', errorData);
        errorMessage = errorData.error?.message || errorData.message || JSON.stringify(errorData) || errorMessage;
      } catch (e) {
        const text = await response.text().catch(() => '');
        console.error('DeepSeek API Error Response:', text);
        errorMessage = text || errorMessage;
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    const step = data.choices?.[0]?.message?.content?.trim();

    if (!step) {
      throw new Error('No response from AI. Please try again.');
    }

    return step;
  } catch (error) {
    console.error('Error generating first step:', error);
    throw new Error(
      error instanceof Error
        ? error.message
        : 'Failed to generate first step. Please try again.'
    );
  }
}

/**
 * Generates the next step for a task, given previous completed steps
 * @param taskDescription - The task the user wants to accomplish
 * @param timeLimit - Available time in minutes (5, 10, or 15)
 * @param completedSteps - Array of previously completed steps
 * @returns An object with the step and whether the task is complete
 */
export async function generateNextStep(
  taskDescription: string,
  timeLimit: number,
  completedSteps: string[]
): Promise<{ step: string; isComplete: boolean }> {
  try {
    const apiKey = getApiKey();
    
    // Create time-specific guidance
    let timeGuidance = '';
    if (timeLimit === 5) {
      timeGuidance = `CRITICAL: You have ONLY 5 minutes. Generate a step that is SMALL and focused - just one small component that fills the time:
- Complete a single, small part of the task
- Do one focused action that takes the full 5 minutes
- Break down the task into its smallest meaningful component for this time`;
    } else if (timeLimit === 10) {
      timeGuidance = `CRITICAL: You have 10 minutes. Generate a step that is MODERATE in scope - a complete small section or multiple related actions:
- Complete a small but complete portion of the task
- Do 2-3 related actions that together fill 10 minutes
- Make meaningful progress on a specific component`;
    } else if (timeLimit === 15) {
      timeGuidance = `CRITICAL: You have 15 minutes. Generate a step that is MORE SUBSTANTIAL - multiple components or a larger section:
- Complete a larger portion with more depth
- Do multiple related actions that together fill 15 minutes
- Make significant progress on a specific part of the task`;
    }

    const completedStepsText = completedSteps.length > 0
      ? `\n\nPreviously completed steps:\n${completedSteps.map((step, i) => `${i + 1}. ${step}`).join('\n')}`
      : '';

    const prompt = `You are a productivity coach helping someone overcome procrastination. The user has already completed some steps and needs the NEXT step to continue making progress.

Task: ${taskDescription}
Available time: ${timeLimit} minutes${completedStepsText}

${timeGuidance}

CRITICAL COMPLETION DETECTION - READ THIS FIRST:
Before generating ANY step, ask yourself: "Is the CORE TASK OBJECTIVE actually achieved?"

A task is COMPLETE when:
- The main objective has been accomplished (e.g., promposal created and delivered, essay written, room cleaned, laundry done)
- The deliverable exists and is ready (e.g., document written, room organized, clothes washed)
- The primary goal is achieved
- For TIME-BOUND tasks (e.g., "exercise for 10 mins", "meditate for 5 mins"): If the completed step already fulfilled the full time duration, the task is COMPLETE
- For SINGLE-ACTION tasks: If the completed step accomplished the entire task, it's COMPLETE (e.g., "exercise for 10 mins" with a 10-min workout = DONE)

A task is NOT complete if you're suggesting:
- Reflection, review, or "think about what you did"
- Follow-up activities or "next steps" 
- Improvements or enhancements beyond the core task
- Planning for future related tasks
- Self-evaluation or assessment
- Another workout/exercise session if they already did the full time requested

SPECIFIC EXAMPLES OF COMPLETION:
- "exercise for 10 mins" → If completed step was a 10-minute workout → COMPLETE (NOT another workout)
- "meditate for 5 mins" → If completed step was 5 minutes of meditation → COMPLETE (NOT another session)
- "create a promposal" → COMPLETE when promposal is created and ready to give (NOT when you reflect on it)
- "write an essay" → COMPLETE when essay is written (NOT when you review or reflect on it)
- "do laundry" → COMPLETE when clothes are washed and put away (NOT when you plan next laundry day)
- "clean my room" → COMPLETE when room is cleaned (NOT when you reflect on the cleaning)
- "read for 15 mins" → If completed step was 15 minutes of reading → COMPLETE (NOT another reading session)

CRITICAL THINKING: Before generating the step, carefully evaluate:
1. What is the CORE objective of this task? What was the user trying to accomplish?
2. Look at the completed steps - do they already fulfill the ENTIRE task objective?
3. For time-bound tasks: Did the completed step use the full time requested? If YES → COMPLETE
4. For single-action tasks: Did the completed step accomplish the whole task? If YES → COMPLETE
5. Have the completed steps achieved that CORE objective? If YES → TASK IS COMPLETE, return "[COMPLETE]"
6. If the core objective is achieved, STOP. Do NOT suggest another session, reflection, follow-up, or next steps.
7. Only generate a step if there's still meaningful work needed to achieve the core objective.

Generate ONLY ONE next step that:
- Is concrete and immediately actionable (not planning, not research, not deciding, NOT reflection)
- Works for ANY type of task - writing, chores, homework, personal work, creative projects, etc.
- Is REALISTIC and achievable within ${timeLimit} minutes
- Will take approximately ${timeLimit} minutes to complete (not trivial, but also not overwhelming)
- Builds logically on the previously completed steps - think about what a human would naturally do next
- Moves the task forward toward achieving the CORE OBJECTIVE
- Is MEANINGFUL - avoid breaking things down unnecessarily just to create more steps
- Is specific and clear with concrete actions
- Avoids trivial steps like "open a document", "write the title", "gather materials", or "think about it"
- Avoids repeating steps that have already been completed
- Avoids overly ambitious steps that would be stressful or impossible in the time given
- NEVER suggests reflection, review, follow-up, or "next steps" as part of task completion

IMPORTANT DECISION RULES:
- If the CORE OBJECTIVE is achieved → Return "[COMPLETE]" immediately. Do NOT stretch it.
- If the task is TIME-BOUND and the completed step fulfilled the full time → Return "[COMPLETE]" (e.g., "exercise for 10 mins" with a 10-min workout = DONE)
- If the task is SIMPLE and the completed steps cover most/all of it → Return "[COMPLETE]"
- If the task is COMPLEX but the core objective is achieved → Return "[COMPLETE]"
- If the completed step already accomplished the entire task → Return "[COMPLETE]"
- Only generate a step if there's still meaningful work needed to achieve the core objective
- Think like a human: what would you naturally do next? Don't artificially break things down
- Quality over quantity: one meaningful step is better than multiple trivial ones
- NEVER suggest another session/round if the task was already completed in the previous step

CRITICAL COMPLETION DETECTION:
- If the CORE TASK OBJECTIVE is achieved based on the completed steps, start your response with "[COMPLETE]" followed by "Task is complete! The core objective has been achieved."
- Do NOT suggest reflection, follow-up, or next steps - these are NOT part of task completion
- If the task needs more work to achieve the core objective, output ONLY the step itself (no "[COMPLETE]" prefix)

The step should feel achievable and motivating, not overwhelming. It should fill the time with actual work, but be realistic about what can be accomplished for this specific type of task.

Output format:
- If task is complete: "[COMPLETE] Task is complete! All steps have been finished."
- If task needs more work: Just the actionable step (no prefix, no explanations, no numbering)`;

    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 200,
      }),
    });

    if (!response.ok) {
      let errorMessage = `API request failed with status ${response.status}`;
      try {
        const errorData = await response.json();
        console.error('DeepSeek API Error:', errorData);
        errorMessage = errorData.error?.message || errorData.message || JSON.stringify(errorData) || errorMessage;
      } catch (e) {
        const text = await response.text().catch(() => '');
        console.error('DeepSeek API Error Response:', text);
        errorMessage = text || errorMessage;
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    const stepText = data.choices?.[0]?.message?.content?.trim();

    if (!stepText) {
      throw new Error('No response from AI. Please try again.');
    }

    // Check if the task is complete
    const isComplete = stepText.startsWith('[COMPLETE]');
    const step = isComplete 
      ? stepText.replace(/^\[COMPLETE\]\s*/i, '').trim()
      : stepText;

    return { step, isComplete };
  } catch (error) {
    console.error('Error generating next step:', error);
    throw new Error(
      error instanceof Error
        ? error.message
        : 'Failed to generate next step. Please try again.'
    );
  }
}

