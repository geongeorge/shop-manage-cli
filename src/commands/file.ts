import { readFileSync, statSync } from "fs";
import { basename } from "path";
import type { Command } from "commander";
import { getGqlClient } from "../client.ts";
import { output, outputError } from "../output.ts";
import type { GlobalOptions } from "../types.ts";

const STAGED_UPLOADS_CREATE = `
  mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
    stagedUploadsCreate(input: $input) {
      stagedTargets {
        url
        resourceUrl
        parameters {
          name
          value
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const FILE_CREATE = `
  mutation fileCreate($files: [FileCreateInput!]!) {
    fileCreate(files: $files) {
      files {
        id
        alt
        createdAt
        ... on MediaImage {
          image {
            url
            width
            height
          }
        }
        ... on GenericFile {
          url
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const FILES_QUERY = `
  query files($first: Int!) {
    files(first: $first, reverse: true) {
      nodes {
        id
        alt
        createdAt
        ... on MediaImage {
          image {
            url
            width
            height
          }
        }
        ... on GenericFile {
          url
        }
      }
    }
  }
`;

function getMimeType(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase();
  const mimeMap: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    webp: "image/webp",
    svg: "image/svg+xml",
    pdf: "application/pdf",
    mp4: "video/mp4",
    webm: "video/webm",
    mov: "video/quicktime",
  };
  return mimeMap[ext || ""] || "application/octet-stream";
}

function getResourceType(mimeType: string): string {
  if (mimeType.startsWith("image/")) return "IMAGE";
  if (mimeType.startsWith("video/")) return "VIDEO";
  return "FILE";
}

export function registerFileCommands(program: Command): void {
  const file = program
    .command("file")
    .description("Manage store files and images");

  file
    .command("upload <path>")
    .description("Upload a file or image")
    .option("--alt <description>", "Alt text for the file")
    .option("--filename <name>", "Custom filename")
    .action(async (filePath: string, opts: { alt?: string; filename?: string }, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const fileName = opts.filename || basename(filePath);
        const mimeType = getMimeType(fileName);
        const resourceType = getResourceType(mimeType);
        const fileSize = statSync(filePath).size.toString();
        const fileBuffer = readFileSync(filePath);

        const client = await getGqlClient(globals.store);

        // Step 1: Create staged upload
        const stagedResult = await client.request(STAGED_UPLOADS_CREATE, {
          variables: {
            input: [{
              filename: fileName,
              mimeType,
              resource: resourceType,
              httpMethod: "POST",
              fileSize,
            }],
          },
        });

        if (stagedResult.errors?.length) {
          outputError(stagedResult.errors[0].message, "STAGED_UPLOAD_FAILED");
        }

        const userErrors = stagedResult.data?.stagedUploadsCreate?.userErrors;
        if (userErrors?.length) {
          outputError(userErrors[0].message, "STAGED_UPLOAD_FAILED");
        }

        const target = stagedResult.data?.stagedUploadsCreate?.stagedTargets?.[0];
        if (!target) {
          outputError("No staged upload target returned", "STAGED_UPLOAD_FAILED");
        }

        // Step 2: Upload file to staged URL
        const formData = new FormData();
        for (const param of target.parameters) {
          formData.append(param.name, param.value);
        }
        formData.append("file", new Blob([fileBuffer], { type: mimeType }), fileName);

        const uploadResponse = await fetch(target.url, {
          method: "POST",
          body: formData,
        });

        if (!uploadResponse.ok) {
          outputError(`Upload failed with status ${uploadResponse.status}`, "FILE_UPLOAD_FAILED");
        }

        // Step 3: Create file in Shopify
        const fileResult = await client.request(FILE_CREATE, {
          variables: {
            files: [{
              alt: opts.alt || "",
              contentType: resourceType,
              originalSource: target.resourceUrl,
            }],
          },
        });

        if (fileResult.errors?.length) {
          outputError(fileResult.errors[0].message, "FILE_CREATE_FAILED");
        }

        const fileUserErrors = fileResult.data?.fileCreate?.userErrors;
        if (fileUserErrors?.length) {
          outputError(fileUserErrors[0].message, "FILE_CREATE_FAILED");
        }

        const createdFile = fileResult.data?.fileCreate?.files?.[0];
        output(createdFile, globals.format);
      } catch (e: any) {
        outputError(e.message, "FILE_UPLOAD_FAILED");
      }
    });

  file
    .command("list")
    .description("List uploaded files")
    .option("--limit <count>", "Number of files to return", "50")
    .action(async (opts: { limit: string }, cmd) => {
      const globals = cmd.optsWithGlobals<GlobalOptions>();
      try {
        const client = await getGqlClient(globals.store);
        const result = await client.request(FILES_QUERY, {
          variables: { first: parseInt(opts.limit, 10) },
        });

        if (result.errors?.length) {
          outputError(result.errors[0].message, "FILE_LIST_FAILED");
        }

        output(result.data?.files?.nodes, globals.format);
      } catch (e: any) {
        outputError(e.message, "FILE_LIST_FAILED");
      }
    });
}
