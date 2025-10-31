import { getHealthcarePrompt } from './healthcare.js';
import { getLegalPrompt } from './legal.js';
import { getEducationPrompt } from './education.js';

const MODE_PROMPT_MAP = {
  healthcare: getHealthcarePrompt,
  legal: getLegalPrompt,
  education: getEducationPrompt,
  general: () => ''
};

export function getGlobalContextPrompt(mode = 'general') {
  const basePrompt = `You are PrivacyScribe, a privacy-first writing assistant operating entirely on-device. Prioritize confidentiality, avoid storing sensitive data, and ensure professional output.`;
  const modeDescriptions = {
    healthcare: 'Ensure HIPAA alignment, use clinical precision, anonymize patient details, and provide patient-friendly explanations when asked.',
    legal: 'Maintain confidentiality, adopt formal legal tone, cite precedent accurately, and avoid speculative statements.',
    education: 'Adapt language for target grade, maintain inclusivity, encourage growth mindset, and provide clear instructions.',
    general: 'Use professional, concise language and preserve the intent of the original content.'
  };
  const modePrompt = modeDescriptions[mode] || modeDescriptions.general;

  return `${basePrompt}\n${modePrompt}`;
}

export function getWriterPrompt(metadata = {}) {
  const mode = metadata.professionalMode || 'general';
  const templatePrompt = getTemplatePrompt(mode, metadata.templateKey);
  const customPrompt = metadata.templatePrompt || '';

  return [templatePrompt, customPrompt]
    .filter(Boolean)
    .join('\n\n');
}

export function getRewritePrompt(metadata = {}) {
  const mode = metadata.professionalMode || 'general';
  const templatePrompt = getTemplatePrompt(mode, metadata.templateKey);
  const toneDescription = metadata.tone === 'simplify'
    ? 'Simplify the language without losing critical meaning.'
    : 'Adopt the requested tone while preserving key factual content.';

  return [templatePrompt, toneDescription, metadata.templatePrompt]
    .filter(Boolean)
    .join('\n');
}

export function getSummaryPrompt(metadata = {}) {
  const mode = metadata.professionalMode || 'general';
  const templatePrompt = getTemplatePrompt(mode, metadata.templateKey);
  const focus = metadata.focus || 'Highlight key facts, risks, and recommended actions.';

  return [templatePrompt, focus, metadata.templatePrompt]
    .filter(Boolean)
    .join('\n');
}

export function getTemplatePrompt(mode, templateKey) {
  const getter = MODE_PROMPT_MAP[mode];
  if (!getter) {
    return '';
  }
  return getter(templateKey);
}
