import type { Command } from "commander";
import { getRestClient } from "../client.ts";
import { output, outputError } from "../output.ts";
import { resolveBodyHtml } from "../stdin.ts";
import type { GlobalOptions } from "../types.ts";

export function registerArticleCommands(program: Command): void {
  const article = program
    .command("article")
    .description("Manage blog articles");

  article
    .command("list")
    .description("List articles in a blog")
    .requiredOption("--blog <blogId>", "Blog ID")
    .action(async (opts: { blog: string }, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const client = await getRestClient(globals.store);
        const response = await client.get(`blogs/${opts.blog}/articles`);
        const data = await response.json();
        output(data.articles, globals.format);
      } catch (e: any) {
        outputError(e.message, "ARTICLE_LIST_FAILED");
      }
    });

  article
    .command("get <id>")
    .description("Get an article by ID")
    .requiredOption("--blog <blogId>", "Blog ID")
    .action(async (id: string, opts: { blog: string }, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const client = await getRestClient(globals.store);
        const response = await client.get(`blogs/${opts.blog}/articles/${id}`);
        const data = await response.json();
        output(data.article, globals.format);
      } catch (e: any) {
        outputError(e.message, "ARTICLE_GET_FAILED");
      }
    });

  article
    .command("create")
    .description("Create a new article")
    .requiredOption("--blog <blogId>", "Blog ID")
    .requiredOption("--title <title>", "Article title")
    .option("--body-html <html>", 'Article body HTML (use "-" to read from stdin)')
    .option("--tags <tags>", "Comma-separated tags")
    .option("--author <author>", "Author name")
    .option("--published", "Publish immediately")
    .option("--image-url <url>", "Featured image URL")
    .option("--image-alt <alt>", "Featured image alt text")
    .action(async (opts: {
      blog: string;
      title: string;
      bodyHtml?: string;
      tags?: string;
      author?: string;
      published?: boolean;
      imageUrl?: string;
      imageAlt?: string;
    }, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const bodyHtml = await resolveBodyHtml(opts.bodyHtml);
        const articleData: Record<string, unknown> = {
          title: opts.title,
        };
        if (bodyHtml) articleData.body_html = bodyHtml;
        if (opts.tags) articleData.tags = opts.tags;
        if (opts.author) articleData.author = opts.author;
        if (opts.published !== undefined) articleData.published = opts.published;
        if (opts.imageUrl) {
          articleData.image = {
            src: opts.imageUrl,
            alt: opts.imageAlt || "",
          };
        }

        const client = await getRestClient(globals.store);
        const response = await client.post(`blogs/${opts.blog}/articles`, {
          data: { article: articleData },
        });
        const data = await response.json();
        output(data.article, globals.format);
      } catch (e: any) {
        outputError(e.message, "ARTICLE_CREATE_FAILED");
      }
    });

  article
    .command("update <id>")
    .description("Update an article")
    .requiredOption("--blog <blogId>", "Blog ID")
    .option("--title <title>", "New title")
    .option("--body-html <html>", 'New body HTML (use "-" to read from stdin)')
    .option("--tags <tags>", "New comma-separated tags")
    .option("--published", "Set as published")
    .option("--unpublished", "Set as draft")
    .option("--image-url <url>", "New featured image URL")
    .option("--image-alt <alt>", "New featured image alt text")
    .action(async (id: string, opts: {
      blog: string;
      title?: string;
      bodyHtml?: string;
      tags?: string;
      published?: boolean;
      unpublished?: boolean;
      imageUrl?: string;
      imageAlt?: string;
    }, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const bodyHtml = await resolveBodyHtml(opts.bodyHtml);
        const articleData: Record<string, unknown> = { id: Number(id) };
        if (opts.title) articleData.title = opts.title;
        if (bodyHtml) articleData.body_html = bodyHtml;
        if (opts.tags) articleData.tags = opts.tags;
        if (opts.published) articleData.published = true;
        if (opts.unpublished) articleData.published = false;
        if (opts.imageUrl) {
          articleData.image = {
            src: opts.imageUrl,
            alt: opts.imageAlt || "",
          };
        }

        const client = await getRestClient(globals.store);
        const response = await client.put(`blogs/${opts.blog}/articles/${id}`, {
          data: { article: articleData },
        });
        const data = await response.json();
        output(data.article, globals.format);
      } catch (e: any) {
        outputError(e.message, "ARTICLE_UPDATE_FAILED");
      }
    });

  article
    .command("delete <id>")
    .description("Delete an article")
    .requiredOption("--blog <blogId>", "Blog ID")
    .action(async (id: string, opts: { blog: string }, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const client = await getRestClient(globals.store);
        await client.delete(`blogs/${opts.blog}/articles/${id}`);
        output({ success: true, deleted: id }, globals.format);
      } catch (e: any) {
        outputError(e.message, "ARTICLE_DELETE_FAILED");
      }
    });

  article
    .command("tags")
    .description("List article tags")
    .option("--blog <blogId>", "Filter tags by blog ID")
    .action(async (opts: { blog?: string }, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const client = await getRestClient(globals.store);
        const endpoint = opts.blog
          ? `blogs/${opts.blog}/articles/tags`
          : "articles/tags";
        const response = await client.get(endpoint);
        const data = await response.json();
        output(data.tags, globals.format);
      } catch (e: any) {
        outputError(e.message, "ARTICLE_TAGS_FAILED");
      }
    });
}
