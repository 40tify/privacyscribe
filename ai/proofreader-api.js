import { checkAPIs, getFactory } from '../utils/feature-detection.js';

let proofreaderInstance;

export async function proofreadContent(text, metadata = {}) {
  await ensureProofreader();
  const proofreader = proofreaderInstance;

  const options = {
    domain: metadata.professionalMode || 'general',
    audience: metadata.audience || 'professional',
    terminology: metadata.terminology || [],
    ...(metadata.options || {})
  };

  const proofreadFn = proofreader?.proofread ?? proofreader?.check;
  if (!proofreadFn) {
    throw new Error('Proofreader function unavailable.');
  }

  const result = await proofreadFn.call(proofreader, {
    content: text,
    options
  });

  return {
    success: true,
    output: result?.corrected ?? text,
    suggestions: result?.suggestions ?? []
  };
}

async function ensureProofreader() {
  const availability = await checkAPIs();
  if (!availability.proofreader) {
    throw new Error('Proofreader API unavailable.');
  }
  if (!proofreaderInstance) {
    const factory = getFactory('proofreader');
    if (!factory?.create) {
      throw new Error('Proofreader factory unavailable.');
    }
    proofreaderInstance = await factory.create({ sharedContext: 'privacyscribe-proofreader' });
  }
}
