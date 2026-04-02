import { Command } from "commander";
import { registerStoreCommands } from "./commands/store.ts";
import { registerBlogCommands } from "./commands/blog.ts";
import { registerArticleCommands } from "./commands/article.ts";
import { registerPageCommands } from "./commands/page.ts";
import { registerFileCommands } from "./commands/file.ts";

const program = new Command();

program
  .name("shopify-manage")
  .description("CLI to manage Shopify stores — blogs, pages, files, and more")
  .version("0.1.0")
  .option("-s, --store <alias>", "store alias to use (defaults to configured default)")
  .option("-f, --format <format>", "output format: json or table", "json");

registerStoreCommands(program);
registerBlogCommands(program);
registerArticleCommands(program);
registerPageCommands(program);
registerFileCommands(program);

program.parse();
