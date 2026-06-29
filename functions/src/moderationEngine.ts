import { PROFANITY_DICTIONARY } from './profanityDictionary';

export const normalizeText = (text: string): string => {
  let normalized = text.toLowerCase();
  normalized = normalized.replace(/\s+/g, '');
  normalized = normalized.replace(/[.,\-_@#$*!%^&+=<>?/"'()[\]{}|\\~`]/g, '');
  normalized = normalized.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '');
  normalized = normalized.replace(/(.)\1+/g, '$1');
  return normalized;
};

export const detectProfanity = (normalizedText: string): boolean => {
  for (const word of PROFANITY_DICTIONARY) {
    const normalizedWord = word.replace(/(.)\1+/g, '$1');
    if (normalizedText.includes(normalizedWord)) {
      return true;
    }
  }
  return false;
};

export const detectSpam = (text: string): { isSpam: boolean; reason?: string } => {
  const phoneRegex = /\b\d{10,}\b/;
  if (phoneRegex.test(text.replace(/[\s-()]/g, ''))) {
    return { isSpam: true, reason: 'Phone numbers are not allowed.' };
  }
  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (urlRegex.test(text) || emailRegex.test(text)) {
    return { isSpam: true, reason: 'Links and emails are not allowed.' };
  }
  const alphaChars = text.replace(/[^a-zA-Z]/g, '');
  if (alphaChars.length > 10) {
    const upperCount = (alphaChars.match(/[A-Z]/g) || []).length;
    if (upperCount / alphaChars.length > 0.8) {
      return { isSpam: true, reason: 'Excessive use of ALL CAPS is not allowed.' };
    }
  }
  const alphanumericRegex = /[a-zA-Z0-9]/;
  if (!alphanumericRegex.test(text)) {
    return { isSpam: true, reason: 'Message must contain text.' };
  }
  return { isSpam: false };
};

export const enforceLimits = (text: string): { isValid: boolean; reason?: string } => {
  if (text.length > 500) {
    return { isValid: false, reason: 'Message exceeds the 500 character limit.' };
  }
  const lines = text.split(/\r\n|\r|\n/);
  if (lines.length > 10) {
    return { isValid: false, reason: 'Message exceeds the 10 line limit.' };
  }
  return { isValid: true };
};

export const validateMessage = (text: string): { isValid: boolean; reason?: string } => {
  const limits = enforceLimits(text);
  if (!limits.isValid) return limits;
  const spam = detectSpam(text);
  if (spam.isSpam) return { isValid: false, reason: spam.reason };
  const normalized = normalizeText(text);
  if (detectProfanity(normalized)) {
    return { isValid: false, reason: 'Your message contains abusive or inappropriate language. Please use respectful language.' };
  }
  return { isValid: true };
};
