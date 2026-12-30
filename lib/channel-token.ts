/** A random UUID for "create channel instantly". randomUUID needs https; this also works on a plain http preview. */
export const newChannelToken = (): string =>
  "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16));
