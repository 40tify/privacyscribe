import { checkAPIs, getFactory } from '../utils/feature-detection.js';
import { getWriterPrompt } from '../templates/shared.js';

let writerInstance;

export async function expandWithWriter(seedText, metadata = {}) {
  await ensureWriter();
  const writer = writerInstance;
  const options = {
    tone: metadata.tone || metadata.tonePreference || 'professional',
    genre: metadata.professionalMode || 'general',
    outline: metadata.outline || [],
    ...metadata.options
  };

  const generateFn = writer?.generate ?? writer?.write;
  const streamingFn = writer?.generateStreaming ?? writer?.writeStreaming;

  if (streamingFn && metadata.stream && typeof metadata.onToken === 'function') {
    const stream = await streamingFn.call(writer, {
      prompt: seedText,
      instructions: getWriterPrompt(metadata),
      options
    });

    for await (const token of stream) {
      metadata.onToken(token);
    }
    return { success: true };
  }

  if (!generateFn) {
    throw new Error('Writer generate function unavailable.');
  }

  const output = await generateFn.call(writer, {
    prompt: seedText,
    instructions: getWriterPrompt(metadata),
    options
  });

  return {
    success: true,
    output: output ?? ''
  };
}

async function ensureWriter() {
  const availability = await checkAPIs();
  if (!availability.writer) {
    throw new Error('Writer API unavailable.');
  }
  if (!writerInstance) {
    const factory = getFactory('writer');
    if (!factory?.create) {
      throw new Error('Writer factory unavailable.');
    }
    writerInstance = await factory.create({ sharedContext: 'privacyscribe-writer' });
  }
}
