/**
 * Encrypts Telegram bot tokens and user sessions at rest (AES-256-GCM, key = APP_ENCRYPTION_KEY).
 * Decrypted values stay on the server: never put them in a response, a log line or an error message.
 */
import { decryptToken, encryptToken } from "@/autodm/token-vault";

const key = (): string => (process.env.APP_ENCRYPTION_KEY ?? "").trim();

export const encryptionReady = (): boolean => /^[0-9a-fA-F]{64}$/.test(key());
export const ENCRYPTION_MISSING = "Encryption is not set up on the server (APP_ENCRYPTION_KEY). Ask the admin to add it first.";
export const seal = (plain: string): string => encryptToken(plain, key());
export const unseal = (sealed: string): string => decryptToken(sealed, key());
