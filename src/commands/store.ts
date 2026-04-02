import type { Command } from "commander";
import { addStore, loadConfig, maskToken, removeStore, setDefaultStore } from "../config.ts";
import { output, outputError } from "../output.ts";
import type { GlobalOptions } from "../types.ts";

export function registerStoreCommands(program: Command): void {
  const store = program
    .command("store")
    .description("Manage store configurations");

  store
    .command("add <alias>")
    .description("Add a new store configuration")
    .requiredOption("-d, --domain <domain>", "Shopify store domain (e.g., store.myshopify.com)")
    .requiredOption("-t, --token <token>", "Admin API access token")
    .option("--display-name <name>", "Display name for the store")
    .action((alias: string, opts: { domain: string; token: string; displayName?: string }, cmd) => {
      try {
        const globals = cmd.optsWithGlobals<GlobalOptions>();
        addStore({
          alias,
          storeDomain: opts.domain,
          accessToken: opts.token,
          displayName: opts.displayName,
        });
        output({ success: true, alias, storeDomain: opts.domain }, globals.format);
      } catch (e: any) {
        outputError(e.message, "STORE_ADD_FAILED");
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
        accessToken: maskToken(s.accessToken),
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
