import type { Command } from "commander";
import { addStore, loadConfig, maskToken, removeStore, setDefaultStore } from "../config.ts";
import { startAuthFlow } from "../auth.ts";
import { output, outputError } from "../output.ts";
import type { GlobalOptions, StoreConfig } from "../types.ts";

export function registerStoreCommands(program: Command): void {
  const store = program
    .command("store")
    .description("Manage store configurations");

  store
    .command("add <alias>")
    .description("Add a new store configuration")
    .requiredOption("-d, --domain <domain>", "Shopify store domain (e.g., store.myshopify.com)")
    .option("-t, --token <token>", "Admin API access token (if you already have one)")
    .option("--client-id <id>", "App client ID (for OAuth flow)")
    .option("--client-secret <secret>", "App client secret (for OAuth flow)")
    .option("--display-name <name>", "Display name for the store")
    .action((alias: string, opts: {
      domain: string;
      token?: string;
      clientId?: string;
      clientSecret?: string;
      displayName?: string;
    }, cmd) => {
      try {
        const globals = cmd.optsWithGlobals<GlobalOptions>();
        if (!opts.token && (!opts.clientId || !opts.clientSecret)) {
          outputError(
            "Provide either --token, or both --client-id and --client-secret for OAuth",
            "STORE_ADD_INVALID",
          );
        }
        const storeConfig: StoreConfig = {
          alias,
          storeDomain: opts.domain,
          accessToken: opts.token || "",
          displayName: opts.displayName,
          clientId: opts.clientId,
          clientSecret: opts.clientSecret,
        };
        addStore(storeConfig);
        const result: Record<string, unknown> = { success: true, alias, storeDomain: opts.domain };
        if (!opts.token) {
          result.note = "No access token yet. Run: shopify-manage store auth " + alias;
        }
        output(result, globals.format);
      } catch (e: any) {
        outputError(e.message, "STORE_ADD_FAILED");
      }
    });

  store
    .command("auth <alias>")
    .description("Authenticate with Shopify OAuth to get an access token")
    .action(async (alias: string, _opts, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const config = loadConfig();
        const storeConfig = config.stores[alias];
        if (!storeConfig) {
          outputError(`Store "${alias}" not found. Run: shopify-manage store add <alias> ...`, "STORE_NOT_FOUND");
        }
        if (!storeConfig.clientId || !storeConfig.clientSecret) {
          outputError(
            `Store "${alias}" has no client credentials. Re-add with --client-id and --client-secret`,
            "STORE_NO_CREDENTIALS",
          );
        }
        const updated = await startAuthFlow(storeConfig);
        output({
          success: true,
          alias,
          storeDomain: updated.storeDomain,
          accessToken: maskToken(updated.accessToken),
          hasRefreshToken: !!updated.refreshToken,
          tokenExpiresAt: updated.tokenExpiresAt || "never",
        }, globals.format);
      } catch (e: any) {
        outputError(e.message, "STORE_AUTH_FAILED");
      }
    });

  store
    .command("list")
    .description("List all configured stores")
    .action((_opts, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      const config = loadConfig();
      const stores = Object.values(config.stores).map((s) => ({
        alias: s.alias,
        storeDomain: s.storeDomain,
        displayName: s.displayName || "",
        accessToken: s.accessToken ? maskToken(s.accessToken) : "(not authenticated)",
        hasClientCredentials: !!(s.clientId && s.clientSecret),
        hasRefreshToken: !!s.refreshToken,
        tokenExpiresAt: s.tokenExpiresAt || "never",
        default: config.defaultStore === s.alias,
      }));
      output(stores, globals.format);
    });

  store
    .command("remove <alias>")
    .description("Remove a store configuration")
    .action((alias: string, _opts, cmd) => {
      try {
        const globals = cmd.optsWithGlobals<GlobalOptions>();
        removeStore(alias);
        output({ success: true, removed: alias }, globals.format);
      } catch (e: any) {
        outputError(e.message, "STORE_REMOVE_FAILED");
      }
    });

  store
    .command("set-default <alias>")
    .description("Set the default store")
    .action((alias: string, _opts, cmd) => {
      try {
        const globals = cmd.optsWithGlobals<GlobalOptions>();
        setDefaultStore(alias);
        output({ success: true, defaultStore: alias }, globals.format);
      } catch (e: any) {
        outputError(e.message, "STORE_SET_DEFAULT_FAILED");
      }
    });
}
