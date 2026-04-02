import type { Command } from "commander";
import { getRestClient } from "../client.ts";
import { output, outputError } from "../output.ts";
import type { GlobalOptions } from "../types.ts";

export function registerBlogCommands(program: Command): void {
  const blog = program
    .command("blog")
    .description("Manage store blogs");

  blog
    .command("list")
    .description("List all blogs")
    .action(async (_opts, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const client = await getRestClient(globals.store);
        const response = await client.get("blogs");
        const data = await response.json();
        output(data.blogs, globals.format);
      } catch (e: any) {
        outputError(e.message, "BLOG_LIST_FAILED");
      }
    });

  blog
    .command("get <id>")
    .description("Get a blog by ID")
    .action(async (id: string, _opts, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const client = await getRestClient(globals.store);
        const response = await client.get(`blogs/${id}`);
        const data = await response.json();
        output(data.blog, globals.format);
      } catch (e: any) {
        outputError(e.message, "BLOG_GET_FAILED");
      }
    });

  blog
    .command("create")
    .description("Create a new blog")
    .requiredOption("--title <title>", "Blog title")
    .action(async (opts: { title: string }, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const client = await getRestClient(globals.store);
        const response = await client.post("blogs", {
          data: { blog: { title: opts.title } },
        });
        const data = await response.json();
        output(data.blog, globals.format);
      } catch (e: any) {
        outputError(e.message, "BLOG_CREATE_FAILED");
      }
    });

  blog
    .command("update <id>")
    .description("Update a blog")
    .option("--title <title>", "New blog title")
    .action(async (id: string, opts: { title?: string }, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const client = await getRestClient(globals.store);
        const blogUpdate: Record<string, unknown> = { id: Number(id) };
        if (opts.title) blogUpdate.title = opts.title;
        const response = await client.put(`blogs/${id}`, {
          data: { blog: blogUpdate },
        });
        const data = await response.json();
        output(data.blog, globals.format);
      } catch (e: any) {
        outputError(e.message, "BLOG_UPDATE_FAILED");
      }
    });

  blog
    .command("delete <id>")
    .description("Delete a blog")
    .action(async (id: string, _opts, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const client = await getRestClient(globals.store);
        await client.delete(`blogs/${id}`);
        output({ success: true, deleted: id }, globals.format);
      } catch (e: any) {
        outputError(e.message, "BLOG_DELETE_FAILED");
      }
    });
}
