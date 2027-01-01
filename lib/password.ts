import { randomBytes } from "node:crypto";
import { argon2Verify, argon2id } from "hash-wasm";

const MEMORY = 19456;
const PASSES = 2;
const PARALLELISM = 1;
const TAG_LENGTH = 32;
const NONCE_LENGTH = 16;
export const MIN_PASSWORD_LENGTH = 10;

export function passwordIsLongEnough(password: string): boolean {
  return password.length >= MIN_PASSWORD_LENGTH;
}

export async function hashPassword(password: string): Promise<string> {
  return argon2id({
    password,
    salt: randomBytes(NONCE_LENGTH),
    parallelism: PARALLELISM,
    iterations: PASSES,
    memorySize: MEMORY,
    hashLength: TAG_LENGTH,
    outputType: "encoded",
  });
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  try {
    return await argon2Verify({ password, hash: stored });
  } catch {
    return false;
  }
}
