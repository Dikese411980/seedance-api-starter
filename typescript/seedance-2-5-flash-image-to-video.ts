// Seedance 2.5 Flash image-to-video starter using the official hotapi-sdk.
// Targets live `seedance-2.5-flash-spicy/image-to-video` today (480p / 720p, no draft).
// Usage: node seedance-2-5-flash-image-to-video.ts <image_path_or_https_url>
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { basename, extname } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream } from "node:stream/web";
import { HotAPI, TaskFailedError, TaskTimeoutError, getTaskUrl } from "hotapi-sdk";

// Live today on HotAPI. Also see seedance-2-6-flash-image-to-video.ts.
const MODEL = "seedance-2.5-flash-spicy/image-to-video";
const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const source = process.argv[2];
if (!source) {
  console.error("Usage: node seedance-2-5-flash-image-to-video.ts <image_path_or_https_url>");
  process.exit(1);
}

const jobId = process.env.JOB_ID || `seedance-flash-i2v-${randomUUID()}`;
console.log(`JOB_ID=${jobId}`);

const client = new HotAPI();

try {
  let imageUrl = source;
  if (!source.startsWith("https://")) {
    const contentType = CONTENT_TYPES[extname(source).toLowerCase()];
    if (!contentType) throw new Error(`Unsupported image type: ${source}`);
    imageUrl = (
      await client.uploads.uploadBytes(await readFile(source), {
        filename: basename(source),
        contentType,
      })
    ).url;
  }

  const queued = await client.generate(
    MODEL,
    {
      prompt: "Gentle dolly-in as evening lanterns flicker on and light rain falls",
      image_url: imageUrl,
      duration_seconds: 5, // 4-30
      resolution: "720p",  // 2.5 Flash supports 480p and 720p (2.6 Flash adds 1080p)
      generate_audio: true,
      output_format: "mp4",
    },
    { idempotencyKey: jobId },
  );
  console.log(`Task ${queued.id} ${queued.status}, estimated credits: ${queued.estimated_credits_cost}`);

  const task = await client.tasks.wait(queued.id, { timeoutMs: 1_800_000, pollIntervalMs: 5_000 });
  const url = getTaskUrl(task);
  if (!url) throw new Error(`Task ${task.id} returned no video URL`);

  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`Download failed: HTTP ${response.status}`);
  await pipeline(
    Readable.fromWeb(response.body as ReadableStream),
    createWriteStream("seedance_2_5_flash_i2v.mp4"),
  );
  console.log("Saved seedance_2_5_flash_i2v.mp4");
} catch (err) {
  if (err instanceof TaskTimeoutError) {
    console.error(`Task ${err.taskId} still running. Rerun with JOB_ID=${jobId}`);
  } else if (err instanceof TaskFailedError) {
    console.error(`Task ${err.taskId} ${err.taskStatus}: ${err.message}`);
  } else {
    console.error(err);
  }
  process.exitCode = 1;
}
