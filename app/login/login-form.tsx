"use client";

import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { safeLoginNext } from "@/lib/login-redirect";
import { OwnerRail } from "../owner-rail";
import { SiteLayout } from "../site-layout";
import { SiteNav } from "../site-nav";

type SessionState = {
  authenticated: boolean;
  password: boolean;
  passkey: boolean;
  setup: boolean;
};

const loggedOut: SessionState = {
  authenticated: false,
  password: false,
  passkey: false,
  setup: false,
};

async function readSession(): Promise<SessionState> {
  const response = await fetch("/api/auth/session");
  if (!response.ok) {
    return loggedOut;
  }
  return (await response.json()) as SessionState;
}

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeLoginNext(searchParams.get("next"));
  const [session, setSession] = useState<SessionState>(loggedOut);
  const [sessionReady, setSessionReady] = useState(false);
  const [setupCode, setSetupCode] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    void readSession().then((next) => {
      setSession(next);
      setSessionReady(true);
    });
  }, []);

  async function refreshSession() {
    const next = await readSession();
    setSession(next);
    setSessionReady(true);
    if (next.authenticated) {
      router.replace(nextPath);
      router.refresh();
    }
  }

  async function completeSetup() {
    setStatus("");
    const response = await fetch("/api/auth/setup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: setupCode, password }),
    });
    if (response.status === 429) {
      setStatus("Too many attempts. Try again later.");
      return;
    }
    if (!response.ok) {
      setStatus("Setup was not accepted.");
      return;
    }
    setSetupCode("");
    setPassword("");
    await refreshSession();
  }

  async function loginWithPassword() {
    setStatus("");
    if (!password) {
      setPasswordError("Enter the password.");
      return;
    }
    setPasswordError("");
    setLoggingIn(true);
    try {
      const response = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (response.status === 429) {
        setPasswordError("Too many attempts. Try again later.");
        return;
      }
      if (!response.ok) {
        setPasswordError("Wrong password.");
        return;
      }
      setPassword("");
      await refreshSession();
    } finally {
      setLoggingIn(false);
    }
  }

  async function loginWithPasskey() {
    setStatus("");
    if (!session.passkey) {
      setPasswordError("Passkey login is unavailable. Use the password.");
      return;
    }
    const optionsResponse = await fetch("/api/auth/passkey/login/options", {
      method: "POST",
    });
    if (!optionsResponse.ok) {
      setPasswordError("Passkey login is unavailable. Use the password.");
      return;
    }
    const optionsJSON =
      (await optionsResponse.json()) as PublicKeyCredentialRequestOptionsJSON;
    try {
      const assertion = await startAuthentication({ optionsJSON });
      const verifyResponse = await fetch("/api/auth/passkey/login/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(assertion),
      });
      if (verifyResponse.status === 429) {
        setPasswordError("Too many attempts. Try again later.");
        return;
      }
      if (!verifyResponse.ok) {
        setPasswordError("Passkey login is unavailable. Use the password.");
        return;
      }
      await refreshSession();
    } catch {
      setPasswordError("Passkey login was cancelled.");
    }
  }

  async function savePasskey() {
    setStatus("");
    const optionsResponse = await fetch("/api/auth/passkey/register/options", {
      method: "POST",
    });
    if (!optionsResponse.ok) {
      setStatus("Could not start passkey setup.");
      return;
    }
    const optionsJSON =
      (await optionsResponse.json()) as PublicKeyCredentialCreationOptionsJSON;
    try {
      const attestation = await startRegistration({ optionsJSON });
      const verifyResponse = await fetch("/api/auth/passkey/register/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(attestation),
      });
      if (!verifyResponse.ok) {
        setStatus("Could not save the passkey.");
        return;
      }
      setStatus("Passkey saved.");
      const next = await readSession();
      setSession(next);
    } catch {
      setStatus("Passkey setup was cancelled.");
    }
  }

  return (
    <SiteLayout rail={<SiteNav />} railEnd={<OwnerRail />}>
      <div className="gr-custom-login">
        <h1 className="gr-title">Log in</h1>
        {!sessionReady ? null : session.authenticated ? (
          <>
            <p>You are logged in.</p>
            <button
              type="button"
              className="gr-button-secondary"
              onClick={() => void savePasskey()}
            >
              Save a passkey
            </button>
            <button
              type="button"
              className="gr-button-primary"
              onClick={() => router.replace(nextPath)}
            >
              Continue
            </button>
          </>
        ) : session.setup ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void completeSetup();
            }}
          >
            <label className="gr-field">
              <span className="gr-label">Setup code</span>
              <input
                className="gr-custom-input"
                autoComplete="one-time-code"
                value={setupCode}
                onChange={(event) => setSetupCode(event.target.value)}
              />
            </label>
            <label className="gr-field">
              <span className="gr-label">New password, at least 10 characters</span>
              <input
                className="gr-custom-input"
                type="password"
                autoComplete="new-password"
                minLength={10}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <button type="submit" className="gr-button-primary">
              Set password
            </button>
          </form>
        ) : session.password ? (
          <>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void loginWithPassword();
              }}
            >
              <label className="gr-field" htmlFor="login-password">
                <span className="gr-label">Password</span>
                <input
                  id="login-password"
                  className="gr-custom-input"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  disabled={loggingIn}
                  aria-invalid={passwordError ? true : undefined}
                  aria-describedby={
                    passwordError ? "login-password-error" : undefined
                  }
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
              <button
                type="submit"
                className="gr-button-primary gr-custom-login-submit"
                disabled={loggingIn}
              >
                {loggingIn ? "Logging in" : "Log in"}
              </button>
              {passwordError ? (
                <p className="gr-error" id="login-password-error" role="alert">
                  <span className="gr-custom-error-mark">!</span>
                  {passwordError}
                </p>
              ) : null}
            </form>
            {session.passkey ? (
              <button
                type="button"
                className="gr-button-secondary gr-custom-login-passkey"
                onClick={() => void loginWithPasskey()}
              >
                Log in with a passkey
              </button>
            ) : null}
          </>
        ) : (
          <p className="gr-meta">Login is not configured.</p>
        )}
        <p className="gr-status" role="status">
          {status}
        </p>
      </div>
    </SiteLayout>
  );
}

export function LoginForm() {
  return (
    <Suspense>
      <LoginFormInner />
    </Suspense>
  );
}
