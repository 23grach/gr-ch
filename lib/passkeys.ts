import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import type {
  AuthenticationResponseJSON,
  AuthenticatorTransport,
  RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { getSql } from "./db";
import { OWNER_DISPLAY_NAME, OWNER_USER_NAME } from "./owner";
import { ensureAuthSchema, requestSite, saveChallenge } from "./auth";

const OWNER_USER_ID = new TextEncoder().encode("gr-ch-owner");

type PasskeyRow = {
  id: string;
  public_key: string;
  counter: number;
  transports: unknown;
};

function asTransports(value: unknown): AuthenticatorTransport[] | undefined {
  const parsed = typeof value === "string" ? JSON.parse(value) : value;
  if (!Array.isArray(parsed)) {
    return undefined;
  }
  return parsed.filter((item): item is AuthenticatorTransport => {
    return typeof item === "string";
  });
}

export async function listPasskeys(): Promise<PasskeyRow[]> {
  await ensureAuthSchema();
  const sql = getSql();
  return (await sql`
    SELECT id, public_key, counter, transports
    FROM auth_passkeys
    ORDER BY created_at
  `) as PasskeyRow[];
}

export async function createLoginOptions(request: Request) {
  const site = requestSite(request);
  const passkeys = await listPasskeys();
  const options = await generateAuthenticationOptions({
    rpID: site.rpID,
    allowCredentials: passkeys.map((passkey) => ({
      id: passkey.id,
      transports: asTransports(passkey.transports),
    })),
    userVerification: "required",
  });
  const challengeId = await saveChallenge("login", options.challenge);
  return { options, challengeId, site };
}

export async function createRegisterOptions(request: Request) {
  const site = requestSite(request);
  const passkeys = await listPasskeys();
  const options = await generateRegistrationOptions({
    rpName: "gr-ch",
    rpID: site.rpID,
    userName: OWNER_USER_NAME,
    userDisplayName: OWNER_DISPLAY_NAME,
    userID: OWNER_USER_ID,
    attestationType: "none",
    excludeCredentials: passkeys.map((passkey) => ({
      id: passkey.id,
      transports: asTransports(passkey.transports),
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "required",
    },
  });
  const challengeId = await saveChallenge("register", options.challenge);
  return { options, challengeId, site };
}

export async function verifyLogin(
  request: Request,
  response: AuthenticationResponseJSON,
  expectedChallenge: string,
): Promise<boolean> {
  const site = requestSite(request);
  const passkeys = await listPasskeys();
  const passkey = passkeys.find((item) => item.id === response.id);
  if (!passkey) {
    return false;
  }
  let verification;
  try {
    verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge,
      expectedOrigin: site.origin,
      expectedRPID: site.rpID,
      credential: {
        id: passkey.id,
        publicKey: isoBase64URL.toBuffer(passkey.public_key),
        counter: passkey.counter,
        transports: asTransports(passkey.transports),
      },
    });
  } catch {
    return false;
  }
  if (!verification.verified) {
    return false;
  }
  const sql = getSql();
  await sql`
    UPDATE auth_passkeys
    SET counter = ${verification.authenticationInfo.newCounter}
    WHERE id = ${passkey.id}
  `;
  return true;
}

export async function verifyRegister(
  request: Request,
  response: RegistrationResponseJSON,
  expectedChallenge: string,
): Promise<boolean> {
  const site = requestSite(request);
  let verification;
  try {
    verification = await verifyRegistrationResponse({
      response,
      expectedChallenge,
      expectedOrigin: site.origin,
      expectedRPID: site.rpID,
    });
  } catch {
    return false;
  }
  if (!verification.verified || !verification.registrationInfo) {
    return false;
  }
  const { credential } = verification.registrationInfo;
  const sql = getSql();
  await sql`
    INSERT INTO auth_passkeys (id, public_key, counter, transports, created_at)
    VALUES (
      ${credential.id},
      ${isoBase64URL.fromBuffer(credential.publicKey)},
      ${credential.counter},
      ${JSON.stringify(response.response.transports ?? [])}::jsonb,
      ${new Date().toISOString()}
    )
    ON CONFLICT (id) DO NOTHING
  `;
  return true;
}
