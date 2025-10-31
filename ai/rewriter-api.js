import { checkAPIs, getFactory } from '../utils/feature-detection.js';
import { getRewritePrompt } from '../templates/shared.js';

let rewriterInstance;

const TONE_MAP = {
  formal: 'formal',
  simplify: 'accessibility',
  empathetic: 'empathetic',
  concise: 'concise'
};

export async function rewriteContent(text, metadata = {}) {
  await ensureRewriter();
  const rewriter = rewriterInstance;
  const tone = TONE_MAP[metadata.tone] || metadata.tone || 'formal';

  const rewriteFn = rewriter?.rewrite ?? rewriter?.transform;
  const streamingFn = rewriter?.rewriteStreaming ?? rewriter?.transformStreaming;

  if (streamingFn && metadata.stream && typeof metadata.onToken === 'function') {
    const stream = await streamingFn.call(rewriter, {
      content: text,
      tone,
      instructions: getRewritePrompt(metadata)
    });

    for await (const token of stream) {
      metadata.onToken(token);
    }
    return { success: true };
  }

  if (!rewriteFn) {
    throw new Error('Rewriter function unavailable.');
  }

  const output = await rewriteFn.call(rewriter, {
    content: text,
    tone,
    instructions: getRewritePrompt(metadata)
  });

  return {
    success: true,
    output: output ?? ''
  };
}

async function ensureRewriter() {
  const availability = await checkAPIs();
  if (!availability.rewriter) {
    throw new Error('Rewriter API unavailable.');
  }
  if (!rewriterInstance) {
    const factory = getFactory('rewriter');
    if (!factory?.create) {
      throw new Error('Rewriter factory unavailable.');
    }
    rewriterInstance = await factory.create({ sharedContext: 'privacyscribe-rewriter' });
  }
}
