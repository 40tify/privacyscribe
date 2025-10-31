import { checkAPIs, getFactory } from '../utils/feature-detection.js';

let translatorInstance;
let languageDetector;

export async function detectLanguage(text) {
  await ensureTranslator();
  const detector = languageDetector;
  const detectFn = detector?.detect ?? detector?.identify;
  if (!detectFn) {
    return { success: false, fallback: 'en' };
  }

  const result = await detectFn.call(detector, text);
  return {
    success: true,
    detected: result?.language ?? 'en',
    confidence: result?.confidence ?? 0,
    fallback: result?.language ?? 'en'
  };
}

export async function translateContent(text, targetLanguage, metadata = {}) {
  await ensureTranslator();
  const translator = translatorInstance;
  const options = {
    domain: metadata.professionalMode || 'general',
    preserveTerminology: metadata.preserveTerminology ?? true,
    ...(metadata.options || {})
  };

  const translateFn = translator?.translate ?? translator?.convert;
  const streamingFn = translator?.translateStreaming ?? translator?.convertStreaming;

  if (streamingFn && metadata.stream && typeof metadata.onToken === 'function') {
    const stream = await streamingFn.call(translator, {
      content: text,
      targetLanguage,
      options
    });

    for await (const token of stream) {
      metadata.onToken(token);
    }
    return { success: true };
  }

  if (!translateFn) {
    throw new Error('Translator function unavailable.');
  }

  const result = await translateFn.call(translator, {
    content: text,
    targetLanguage,
    options
  });

  return {
    success: true,
    output: result?.translated ?? ''
  };
}

async function ensureTranslator() {
  const availability = await checkAPIs();
  if (!availability.translator) {
    throw new Error('Translator API unavailable.');
  }
  if (!translatorInstance) {
    const factory = getFactory('translator');
    if (!factory?.create) {
      throw new Error('Translator factory unavailable.');
    }
    translatorInstance = await factory.create({ sharedContext: 'privacyscribe-translator' });
  }
  if (!languageDetector) {
    const factory = getFactory('translator');
    if (factory?.createDetector) {
      languageDetector = await factory.createDetector({ sharedContext: 'privacyscribe-detector' });
    }
  }
}
