export const healthcareTemplates = {
  soap: {
    name: 'SOAP Note',
    description: 'Subjective, Objective, Assessment, Plan structure for clinical encounters.',
    prompt: `You are drafting a SOAP note. Maintain HIPAA compliance, exclude personally identifiable information, and write in concise clinical language. Structure the output with headings: Subjective, Objective, Assessment, Plan.`
  },
  discharge: {
    name: 'Discharge Summary',
    description: 'Summarize hospitalization details for discharge.',
    prompt: `Create a discharge summary that highlights patient presentation, hospital course, procedures, medications, and follow-up instructions. Use patient-friendly language for discharge instructions while keeping clinical accuracy.`
  },
  education: {
    name: 'Patient Education',
    description: 'Simplify medical information for patients and caregivers.',
    prompt: `Provide patient education material that explains the condition, treatment plan, and self-care tips in plain language. Emphasize empathy, clarity, and actionable steps.`
  }
};

export function getHealthcarePrompt(key) {
  return healthcareTemplates[key]?.prompt ?? '';
}
