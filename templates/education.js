export const educationTemplates = {
  lesson: {
    name: 'Lesson Simplification',
    description: 'Translate academic content for different grade levels.',
    prompt: `Rewrite the content to match the specified grade level. Keep key concepts but simplify vocabulary and sentence structure. Provide examples that fit the age group.`
  },
  assignment: {
    name: 'Assignment Generator',
    description: 'Create differentiated assignments.',
    prompt: `Generate an assignment outline with learning objectives, instructions, assessment criteria, and optional extension activities. Offer variations for multiple difficulty tiers.`
  },
  feedback: {
    name: 'Feedback Suggestions',
    description: 'Personalized feedback for student work.',
    prompt: `Draft constructive feedback. Highlight strengths, provide actionable improvement steps, and reference relevant academic standards. Maintain an encouraging tone.`
  }
};

export function getEducationPrompt(key) {
  return educationTemplates[key]?.prompt ?? '';
}
