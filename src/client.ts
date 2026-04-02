import { createAdminRestApiClient, createAdminApiClient } from "@shopify/admin-api-client";
import { getStoreWithValidToken } from "./config.ts";
import { outputError } from "./output.ts";

const API_VERSION = "2026-04";

export async function getRestClient(alias?: string) {
  try {
    const store = await getStoreWithValidToken(alias);
    if (!store.accessToken) {
      outputError(`Store "${store.alias}" has no access token. Run: shopify-manage store auth ${store.alias}`, "NO_TOKEN");
    }
    return createAdminRestApiClient({
      storeDomain: store.storeDomain,
      apiVersion: API_VERSION,
      accessToken: store.accessToken,
    });
  } catch (e: any) {
    outputError(e.message, "CLIENT_ERROR");
  }
}

export async function getGqlClient(alias?: string) {
  try {
    const store = await getStoreWithValidToken(alias);
    if (!store.accessToken) {
      outputError(`Store "${store.alias}" has no access token. Run: shopify-manage store auth ${store.alias}`, "NO_TOKEN");
    }
    return createAdminApiClient({
      storeDomain: store.storeDomain,
      apiVersion: API_VERSION,
      accessToken: store.accessToken,
    });
  } catch (e: any) {
    outputError(e.message, "CLIENT_ERROR");
  }
}
