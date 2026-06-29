import { PROFANITY_DICTIONARY } from './profanityDictionary';

export const normalizeText = (text: string): string => {
  // 1. Lowercase
  let normalized = text.toLowerCase();
  // 2. Remove extra spaces
  normalized = normalized.replace(/\s+/g, '');
  // 3. Remove symbols, dots, commas, emojis, unicode tricks
  // This regex keeps only alphanumeric characters (including unicode letters for Hindi/etc if we wanted, but let's stick to strict latin/numbers for normalization of common abuses)
  // Actually, to support Hindi scripts, we should strip specific symbols, or just keep letters and numbers.
  normalized = normalized.replace(/[.,\-_@#$*!%^&+=<>?/"'()[\]{}|\\~`]/g, '');
  // Strip emojis (basic emoji ranges)
  normalized = normalized.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '');
  
  // 4. Remove repeated letters (e.g., maaadarchood -> madarchod, m@@c -> mc (since @ removed, mmc -> mc))
  // We use a regex to replace 2 or more of the same character with a single character.
  // Note: some words naturally have double letters (e.g., 'fucking'), so our dictionary needs to handle the fully compressed version ('fuking' or 'fucking' if we compress > 2)
  // To be safe, let's compress 3+ consecutive identical characters into 1, or even 2+ into 1.
  // We'll compress 2+ into 1 for maximum aggressive normalization against bypasses.
  normalized = normalized.replace(/(.)\1+/g, '$1');

  return normalized;
};

export const detectProfanity = (normalizedText: string): boolean => {
  // We check if the normalized text contains any of the profanity words
  // Since we completely removed spaces and repeated chars in normalization,
  // the profanity dictionary words should ideally also be normalized.
  // We will run the dictionary words through the same repeated-character stripping just in case.
  for (const word of PROFANITY_DICTIONARY) {
    const normalizedWord = word.replace(/(.)\1+/g, '$1');
    if (normalizedText.includes(normalizedWord)) {
      return true;
    }
  }
  return false;
};

export const detectSpam = (text: string): { isSpam: boolean; reason?: string } => {
  // 1. Check for Phone numbers (10+ digits)
  const phoneRegex = /\b\d{10,}\b/;
  if (phoneRegex.test(text.replace(/[\s-()]/g, ''))) {
    return { isSpam: true, reason: 'Phone numbers are not allowed.' };
  }

  // 2. Check for suspicious URLs or emails
  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i;
  // A simple email check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (urlRegex.test(text) || emailRegex.test(text)) {
    return { isSpam: true, reason: 'Links and emails are not allowed.' };
  }

  // 3. Excessive CAPS (if more than 80% of alphabetical chars are uppercase, and length > 10)
  const alphaChars = text.replace(/[^a-zA-Z]/g, '');
  if (alphaChars.length > 10) {
    const upperCount = (alphaChars.match(/[A-Z]/g) || []).length;
    if (upperCount / alphaChars.length > 0.8) {
      return { isSpam: true, reason: 'Excessive use of ALL CAPS is not allowed.' };
    }
  }

  // 4. Only emojis or symbols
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
