import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { homedir } from "os";
import { join } from "path";
import type { AppConfig, StoreConfig } from "./types.ts";

const CONFIG_DIR = join(homedir(), ".shopify-manage");
const CONFIG_FILE = join(CONFIG_DIR, "config.json");

function ensureConfigDir(): void {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

export function loadConfig(): AppConfig {
  ensureConfigDir();
  if (!existsSync(CONFIG_FILE)) {
    return { defaultStore: null, stores: {} };
  }
  const raw = readFileSync(CONFIG_FILE, "utf-8");
  return JSON.parse(raw) as AppConfig;
}

export function saveConfig(config: AppConfig): void {
  ensureConfigDir();
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2) + "\n");
}

export function addStore(store: StoreConfig): void {
  const config = loadConfig();
  config.stores[store.alias] = store;
  if (!config.defaultStore) {
    config.defaultStore = store.alias;
  }
  saveConfig(config);
}

export function updateStore(alias: string, updates: Partial<StoreConfig>): void {
  const config = loadConfig();
  if (!config.stores[alias]) {
    throw new Error(`Store "${alias}" not found`);
  }
  config.stores[alias] = { ...config.stores[alias], ...updates };
  saveConfig(config);
}

export function removeStore(alias: string): void {
  const config = loadConfig();
  if (!config.stores[alias]) {
    throw new Error(`Store "${alias}" not found`);
  }
  delete config.stores[alias];
  if (config.defaultStore === alias) {
    const remaining = Object.keys(config.stores);
    config.defaultStore = remaining.length > 0 ? remaining[0] : null;
  }
  saveConfig(config);
}

export function setDefaultStore(alias: string): void {
  const config = loadConfig();
  if (!config.stores[alias]) {
    throw new Error(`Store "${alias}" not found`);
  }
  config.defaultStore = alias;
  saveConfig(config);
}

export function getStore(alias?: string): StoreConfig {
  const config = loadConfig();
  const targetAlias = alias || config.defaultStore;
  if (!targetAlias) {
    throw new Error("No store specified and no default store configured. Run: shopify-manage store add <alias> --domain <domain> --client-id <id> --client-secret <secret>");
  }
  const store = config.stores[targetAlias];
  if (!store) {
    throw new Error(`Store "${targetAlias}" not found. Run: shopify-manage store list`);
  }
  return store;
}

export function isTokenExpired(store: StoreConfig): boolean {
  if (!store.tokenExpiresAt) return false; // non-expiring token
  return new Date(store.tokenExpiresAt) <= new Date();
}

export async function refreshAccessToken(store: StoreConfig): Promise<StoreConfig> {
  if (!store.refreshToken || !store.clientId || !store.clientSecret) {
    throw new Error(`Store "${store.alias}" has an expired token but no refresh token or client credentials. Run: shopify-manage store auth ${store.alias}`);
  }

  const response = await fetch(`https://${store.storeDomain}/admin/oauth/access_token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams({
      client_id: store.clientId,
      client_secret: store.clientSecret,
      grant_type: "refresh_token",
      refresh_token: store.refreshToken,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Token refresh failed (${response.status}): ${text}`);
  }

  const data = await response.json() as {
    access_token: string;
    expires_in: number;
    refresh_token: string;
    refresh_token_expires_in: number;
  };

  const now = new Date();
  const updated: Partial<StoreConfig> = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    tokenExpiresAt: new Date(now.getTime() + data.expires_in * 1000).toISOString(),
    refreshTokenExpiresAt: new Date(now.getTime() + data.refresh_token_expires_in * 1000).toISOString(),
  };

  updateStore(store.alias, updated);
  return { ...store, ...updated };
}

export async function getStoreWithValidToken(alias?: string): Promise<StoreConfig> {
  let store = getStore(alias);
  if (isTokenExpired(store)) {
    store = await refreshAccessToken(store);
  }
  return store;
}

export function maskToken(token: string): string {
  if (token.length <= 8) return "****";
  return token.slice(0, 4) + "..." + token.slice(-4);
}
