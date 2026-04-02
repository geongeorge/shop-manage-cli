import { createAdminRestApiClient, createAdminApiClient } from "@shopify/admin-api-client";
import { getStore } from "./config.ts";
import { outputError } from "./output.ts";

const API_VERSION = "2025-04";

export function getRestClient(alias?: string) {
  try {
    const store = getStore(alias);
    return createAdminRestApiClient({
      storeDomain: store.storeDomain,
      apiVersion: API_VERSION,
      accessToken: store.accessToken,
    });
  } catch (e: any) {
    outputError(e.message, "CLIENT_ERROR");
  }
}

export function getGqlClient(alias?: string) {
  try {
    const store = getStore(alias);
    return createAdminApiClient({
      storeDomain: store.storeDomain,
      apiVersion: API_VERSION,
      accessToken: store.accessToken,
    });
  } catch (e: any) {
    outputError(e.message, "CLIENT_ERROR");
  }
}
