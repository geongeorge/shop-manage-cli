import type { Command } from "commander";
import { getRestClient } from "../client.ts";
import { output, outputError } from "../output.ts";
import { resolveBodyHtml } from "../stdin.ts";
import type { GlobalOptions } from "../types.ts";

export function registerPageCommands(program: Command): void {
  const page = program
    .command("page")
    .description("Manage store pages");

  page
    .command("list")
    .description("List all pages")
    .action(async (_opts, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const client = await getRestClient(globals.store);
        const response = await client.get("pages");
        const data = await response.json();
        output(data.pages, globals.format);
      } catch (e: any) {
        outputError(e.message, "PAGE_LIST_FAILED");
      }
    });

  page
    .command("get <id>")
    .description("Get a page by ID")
    .action(async (id: string, _opts, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const client = await getRestClient(globals.store);
        const response = await client.get(`pages/${id}`);
        const data = await response.json();
        output(data.page, globals.format);
      } catch (e: any) {
        outputError(e.message, "PAGE_GET_FAILED");
      }
    });

  page
    .command("create")
    .description("Create a new page")
    .requiredOption("--title <title>", "Page title")
    .option("--body-html <html>", 'Page body HTML (use "-" to read from stdin)')
    .action(async (opts: { title: string; bodyHtml?: string }, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const bodyHtml = await resolveBodyHtml(opts.bodyHtml);
        const pageData: Record<string, unknown> = { title: opts.title };
        if (bodyHtml) pageData.body_html = bodyHtml;

        const client = await getRestClient(globals.store);
        const response = await client.post("pages", {
          data: { page: pageData },
        });
        const data = await response.json();
        output(data.page, globals.format);
      } catch (e: any) {
        outputError(e.message, "PAGE_CREATE_FAILED");
      }
    });

  page
    .command("update <id>")
    .description("Update a page")
    .option("--title <title>", "New title")
    .option("--body-html <html>", 'New body HTML (use "-" to read from stdin)')
    .action(async (id: string, opts: { title?: string; bodyHtml?: string }, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const bodyHtml = await resolveBodyHtml(opts.bodyHtml);
        const pageData: Record<string, unknown> = { id: Number(id) };
        if (opts.title) pageData.title = opts.title;
        if (bodyHtml) pageData.body_html = bodyHtml;

        const client = await getRestClient(globals.store);
        const response = await client.put(`pages/${id}`, {
          data: { page: pageData },
        });
        const data = await response.json();
        output(data.page, globals.format);
      } catch (e: any) {
        outputError(e.message, "PAGE_UPDATE_FAILED");
      }
    });

  page
    .command("delete <id>")
    .description("Delete a page")
    .action(async (id: string, _opts, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const client = await getRestClient(globals.store);
        await client.delete(`pages/${id}`);
        output({ success: true, deleted: id }, globals.format);
      } catch (e: any) {
        outputError(e.message, "PAGE_DELETE_FAILED");
      }
    });
}
