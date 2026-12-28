export const ACCESS_KEY_HEADER = 'X-App-Key';

/** At least 12 characters, and only those that can travel in an HTTP header. */
export const ACCESS_KEY_PATTERN = /^[\x21-\x7e]{12,}$/;
