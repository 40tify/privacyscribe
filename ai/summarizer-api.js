import { checkAPIs, getFactory } from '../utils/feature-detection.js';
import { getSummaryPrompt } from '../templates/shared.js';

let summarizerInstance;

export async function summarizeContent(text, metadata = {}) {
  await ensureSummarizer();
  const summarizer = summarizerInstance;
  const strategy = metadata.strategy || 'key-points';

  const summarizeFn = summarizer?.summarize ?? summarizer?.shorten;
  const streamingFn = summarizer?.summarizeStreaming ?? summarizer?.shortenStreaming;

  if (streamingFn && metadata.stream && typeof metadata.onToken === 'function') {
    const stream = await streamingFn.call(summarizer, {
      content: text,
      strategy,
      instructions: getSummaryPrompt(metadata)
    });

    for await (const token of stream) {
      metadata.onToken(token);
    }
    return { success: true };
  }

  if (!summarizeFn) {
    throw new Error('Summarizer function unavailable.');
  }

  const result = await summarizeFn.call(summarizer, {
    content: text,
    strategy,
    instructions: getSummaryPrompt(metadata)
  });

  return {
    success: true,
    output: result?.summary ?? ''
  };
}

async function ensureSummarizer() {
  const availability = await checkAPIs();
  if (!availability.summarizer) {
    throw new Error('Summarizer API unavailable.');
  }
  if (!summarizerInstance) {
    const factory = getFactory('summarizer');
    if (!factory?.create) {
      throw new Error('Summarizer factory unavailable.');
    }
    summarizerInstance = await factory.create({ sharedContext: 'privacyscribe-summarizer' });
  }
}
