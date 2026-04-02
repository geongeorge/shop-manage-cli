export interface StoreConfig {
  alias: string;
  storeDomain: string;
  accessToken: string;
  displayName?: string;
  clientId?: string;
  clientSecret?: string;
  refreshToken?: string;
  tokenExpiresAt?: string; // ISO date string
  refreshTokenExpiresAt?: string; // ISO date string
}

export interface AppConfig {
  defaultStore: string | null;
  stores: Record<string, StoreConfig>;
}

export type OutputFormat = "json" | "table";

export interface GlobalOptions {
  store?: string;
  format: OutputFormat;
}
