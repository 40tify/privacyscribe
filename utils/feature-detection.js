const FEATURE_FACTORIES = {
  prompt: (scope) => scope?.ai?.languageModel ?? scope?.LanguageModel,
  writer: (scope) => scope?.ai?.writer ?? scope?.Writer,
  rewriter: (scope) => scope?.ai?.rewriter ?? scope?.Rewriter,
  proofreader: (scope) => scope?.ai?.proofreader ?? scope?.Proofreader,
  translator: (scope) => scope?.ai?.translator ?? scope?.Translator,
  summarizer: (scope) => scope?.ai?.summarizer ?? scope?.Summarizer
};

const availabilityListeners = new Set();

export async function checkAPIs() {
  const scope = getGlobalScope();
  const available = Object.fromEntries(
    Object.entries(FEATURE_FACTORIES).map(([feature, getter]) => [
      feature,
      Boolean(scope && getter(scope)?.create)
    ])
  );

  notifyListeners(available);
  return available;
}

export async function ensureModelsAvailable(action) {
  const availability = await checkAPIs();

  switch (action) {
    case 'rewrite-formal':
    case 'rewrite-simplify':
      assertAvailability('rewriter', availability);
      break;
    case 'grammar-check':
      assertAvailability('proofreader', availability);
      break;
    case 'translate':
      assertAvailability('translator', availability);
      break;
    case 'summarize':
      assertAvailability('summarizer', availability);
      break;
    case 'expand':
      assertAvailability('writer', availability);
      break;
    case 'prompt-generate':
    default:
      assertAvailability('prompt', availability);
      break;
  }
}

export function onAvailabilityChange(listener) {
  availabilityListeners.add(listener);
  return () => availabilityListeners.delete(listener);
}

export function firstAvailableFeature() {
  return checkAPIs().then((availability) => {
    return Object.entries(availability)
      .filter(([, isAvailable]) => isAvailable)
      .map(([key]) => key);
  });
}

export async function promptModelDownload() {
  console.warn('Prompt model missing. Asking Chrome to download.');
  const scope = getGlobalScope();
  const factory = getFactory('prompt');
  if (!factory?.create) {
    throw new Error('Language model API unavailable; ensure Chrome built-in AI preview is enabled.');
  }

  await factory.create({
    automaticDownload: true,
    sharedContext: 'privacyscribe-download'
  });
}

export function getFactory(feature) {
  const scope = getGlobalScope();
  return FEATURE_FACTORIES[feature]?.(scope);
}

function assertAvailability(feature, availability) {
  if (!availability?.[feature]) {
    throw new Error(`Required feature ${feature} is unavailable on this device.`);
  }
}

function notifyListeners(availability) {
  availabilityListeners.forEach((listener) => {
    try {
      listener(availability);
    } catch (error) {
      console.warn('Availability listener errored', error);
    }
  });
}

function getGlobalScope() {
  if (typeof self !== 'undefined') {
    return self;
  }
  if (typeof window !== 'undefined') {
    return window;
  }
  return globalThis;
}
