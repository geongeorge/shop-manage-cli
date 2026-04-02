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
    throw new Error("No store specified and no default store configured. Run: shopify-manage store add <alias> --domain <domain> --token <token>");
  }
  const store = config.stores[targetAlias];
  if (!store) {
    throw new Error(`Store "${targetAlias}" not found. Run: shopify-manage store list`);
  }
  return store;
}

export function maskToken(token: string): string {
  if (token.length <= 8) return "****";
  return token.slice(0, 4) + "..." + token.slice(-4);
}
