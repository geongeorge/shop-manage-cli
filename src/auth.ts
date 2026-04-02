import { updateStore } from "./config.ts";
import type { StoreConfig } from "./types.ts";

const REDIRECT_PORT = 4567;
const REDIRECT_URI = `http://localhost:${REDIRECT_PORT}/auth/callback`;
const SCOPES = "read_content,write_content,read_files,write_files";

export function getAuthorizeUrl(store: StoreConfig): string {
  const params = new URLSearchParams({
    client_id: store.clientId!,
    scope: SCOPES,
    redirect_uri: REDIRECT_URI,
  });
  return `https://${store.storeDomain}/admin/oauth/authorize?${params}`;
}

export async function startAuthFlow(store: StoreConfig): Promise<StoreConfig> {
  const authorizeUrl = getAuthorizeUrl(store);

  console.error(`\nOpen this URL in your browser to authorize:\n`);
  console.error(authorizeUrl);
  console.error(`\nWaiting for authorization callback on port ${REDIRECT_PORT}...\n`);

  // Try to open browser automatically
  try {
    const proc = Bun.spawn(["open", authorizeUrl], { stdout: "ignore", stderr: "ignore" });
    await proc.exited;
  } catch {
    // Ignore — user can open manually
  }

  // Start local server to receive the OAuth callback
  const code = await waitForAuthCode();

  // Exchange code for access token
  const tokenData = await exchangeCodeForToken(store, code);

  const now = new Date();
  const updates: Partial<StoreConfig> = {
    accessToken: tokenData.access_token,
  };

  // Handle expiring tokens (have refresh_token)
  if (tokenData.refresh_token) {
    updates.refreshToken = tokenData.refresh_token;
    updates.tokenExpiresAt = new Date(now.getTime() + tokenData.expires_in * 1000).toISOString();
    updates.refreshTokenExpiresAt = new Date(now.getTime() + tokenData.refresh_token_expires_in * 1000).toISOString();
  }

  updateStore(store.alias, updates);
  return { ...store, ...updates };
}

function waitForAuthCode(): Promise<string> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      server.stop();
      reject(new Error("Authorization timed out after 5 minutes"));
    }, 5 * 60 * 1000);

    const server = Bun.serve({
      port: REDIRECT_PORT,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname !== "/auth/callback") {
          return new Response("Not found", { status: 404 });
        }

        const code = url.searchParams.get("code");
        if (!code) {
          return new Response("Missing authorization code", { status: 400 });
        }

        clearTimeout(timeout);
        // Stop server after a short delay to allow the response to be sent
        setTimeout(() => server.stop(), 500);
        resolve(code);

        return new Response(
          `<html><body><h1>Authorization successful!</h1><p>You can close this tab and return to the terminal.</p></body></html>`,
          { headers: { "Content-Type": "text/html" } },
        );
      },
    });
  });
}

async function exchangeCodeForToken(
  store: StoreConfig,
  code: string,
): Promise<{
  access_token: string;
  expires_in: number;
  refresh_token: string;
  refresh_token_expires_in: number;
  scope: string;
}> {
  const response = await fetch(`https://${store.storeDomain}/admin/oauth/access_token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams({
      client_id: store.clientId!,
      client_secret: store.clientSecret!,
      code,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Token exchange failed (${response.status}): ${text}`);
  }

  return response.json() as any;
}
