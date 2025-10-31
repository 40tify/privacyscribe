export const legalTemplates = {
  caseBrief: {
    name: 'Case Brief',
    description: 'Summarize case facts, issues, holding, and rationale.',
    prompt: `Draft a legal case brief including Case Name, Citation, Key Facts, Issues, Holding, Reasoning, and Notes. Maintain a formal legal tone and cite precedent where relevant.`
  },
  clientLetter: {
    name: 'Client Communication',
    description: 'Professional correspondence to clients.',
    prompt: `Compose a client-facing communication. Use clear and formal language, summarize key developments, outline risks, and include next steps. Maintain confidentiality markers where appropriate.`
  },
  discoverySummary: {
    name: 'Discovery Summary',
    description: 'Condense discovery documents into actionable insights.',
    prompt: `Summarize discovery materials. Highlight critical evidence, contradictions, timelines, and outstanding requests. Use bullet points for clarity and maintain legal objectivity.`
  }
};

export function getLegalPrompt(key) {
  return legalTemplates[key]?.prompt ?? '';
}
