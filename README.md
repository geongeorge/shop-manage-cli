# shopify-manage

CLI to manage multiple Shopify stores — blogs, articles, pages, and file uploads.

Built with Bun + TypeScript. Designed to be AI-agent friendly with JSON output, structured errors, and non-interactive usage.

## Install

```bash
bun install
bun link
```

## Setup

Add a store:

```bash
shopify-manage store add pixi --domain pixi-order-printer.myshopify.com --token shpat_xxx
shopify-manage store add hype --domain hype-discounts.myshopify.com --token shpat_xxx
shopify-manage store add gst --domain gst-pro-india.myshopify.com --token shpat_xxx
```

Set default store:

```bash
shopify-manage store set-default pixi
```

## Usage

### Global Options

| Flag | Description |
|------|-------------|
| `-s, --store <alias>` | Target store (defaults to configured default) |
| `-f, --format <format>` | Output format: `json` (default) or `table` |

### Store Management

```bash
shopify-manage store list
shopify-manage store remove <alias>
```

### Blogs

```bash
shopify-manage blog list
shopify-manage blog get <id>
shopify-manage blog create --title "News"
shopify-manage blog update <id> --title "Updated"
shopify-manage blog delete <id>
```

### Articles

```bash
shopify-manage article list --blog <blog_id>
shopify-manage article get <id> --blog <blog_id>
shopify-manage article create --blog <blog_id> --title "Post" --body-html "<p>Hello</p>"
shopify-manage article create --blog <blog_id> --title "Post" --body-html - < post.html
shopify-manage article update <id> --blog <blog_id> --title "Updated"
shopify-manage article delete <id> --blog <blog_id>
shopify-manage article tags --blog <blog_id>
```

Article create/update options:
- `--tags "seo,tips"` — comma-separated tags
- `--author "Name"` — author name
- `--published` / `--unpublished` — publish state
- `--image-url <url>` — featured image URL
- `--image-alt <alt>` — featured image alt text
- `--body-html -` — read HTML from stdin

### Pages

```bash
shopify-manage page list
shopify-manage page get <id>
shopify-manage page create --title "About" --body-html "<p>About us</p>"
shopify-manage page update <id> --title "Updated"
shopify-manage page delete <id>
```

### File Upload

Upload images and files to Shopify CDN:

```bash
shopify-manage file upload ./hero.jpg --alt "Hero banner"
shopify-manage file upload ./doc.pdf --filename "guide.pdf"
shopify-manage file list --limit 20
```

Returns the CDN URL after upload. Supports: jpg, png, gif, webp, svg, pdf, mp4, webm, mov.

## AI Agent Usage

All commands output JSON to stdout by default. Errors go to stderr as `{ "error": "...", "code": "..." }`. Exit code 0 on success, 1 on failure. HTML content can be piped via stdin with `--body-html -`.

## Config

Credentials are stored in `~/.shopify-manage/config.json`. Access tokens are masked in `store list` output.
