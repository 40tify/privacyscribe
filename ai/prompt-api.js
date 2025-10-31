import { checkAPIs, promptModelDownload, getFactory } from '../utils/feature-detection.js';
import { getGlobalContextPrompt } from '../templates/shared.js';

let languageModelPromise;

export async function createPromptSession(userPrompt, metadata = {}) {
  await ensureLanguageModel();
  const model = await languageModelPromise;
  const systemPrompt = buildSystemPrompt(metadata);

  const promptFn = model.prompt ?? model.generate?.bind(model);
  const streamingFn = model.streamingPrompt ?? model.promptStreaming ?? null;

  if (metadata.stream && typeof metadata.onToken === 'function' && streamingFn) {
    const streamPayload = buildPromptPayload(systemPrompt, userPrompt, metadata.options);
    const stream = await invokeWithFallback(streamingFn, model, streamPayload, systemPrompt, userPrompt, metadata.options);
    for await (const token of stream) {
      metadata.onToken(token);
    }
    return { success: true };
  }

  if (!promptFn) {
    throw new Error('Language model prompt function unavailable.');
  }

  const result = await invokeWithFallback(promptFn, model, buildPromptPayload(systemPrompt, userPrompt, metadata.options), systemPrompt, userPrompt, metadata.options);
  return {
    success: true,
    output: result ?? ''
  };
}

async function ensureLanguageModel() {
  const availability = await checkAPIs();
  if (!availability.prompt) {
    await promptModelDownload();
  }

  if (!languageModelPromise) {
    languageModelPromise = loadLanguageModel();
  }

  return languageModelPromise;
}

async function loadLanguageModel() {
  const factory = getFactory('prompt');
  if (!factory?.create) {
    throw new Error('LanguageModel API unavailable. Enable Chrome built-in AI preview.');
  }

  const sharedContext = getSharedContext();
  return factory.create({
    sharedContext,
    systemPrompt: getGlobalContextPrompt()
  });
}

function buildSystemPrompt(metadata) {
  const templatePrompt = metadata?.templatePrompt || '';
  const role = metadata?.professionalMode ?? 'general';
  return [getGlobalContextPrompt(role), templatePrompt].filter(Boolean).join('\n\n');
}

function getSharedContext() {
  return 'privacyscribe-core';
}

function buildPromptPayload(systemPrompt, userPrompt, options) {
  return {
    systemPrompt,
    prompt: userPrompt,
    ...(options ?? {})
  };
}

async function invokeWithFallback(fn, context, objectPayload, systemPrompt, userPrompt, options) {
  try {
    return await fn.call(context, objectPayload);
  } catch (error) {
    // Retry with legacy signature (systemPrompt, prompt, options).
    return fn.call(context, systemPrompt, userPrompt, options ?? {});
  }
}

