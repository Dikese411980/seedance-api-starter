// Seedance 2.6 text-to-video starter using the official hotapi-sdk.
// Targets live `seedance-2.6-spicy/text-to-video` (720p, 1080p, 4k; 4-30s or -1 auto).
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream } from "node:stream/web";
import { HotAPI, TaskFailedError, TaskTimeoutError, getTaskUrl } from "hotapi-sdk";

const MODEL = "seedance-2.6-spicy/text-to-video";

const INPUT = {
  prompt: "Slow tracking shot across a sunlit coastal boardwalk at dusk, ocean mist catching warm streetlights",
  duration_seconds: 5, // 4-30, or -1 for auto
  resolution: "720p",  // 720p, 1080p, or 4k
  ratio: "16:9",       // 21:9, 16:9, 4:3, 1:1, 3:4, 9:16, or adaptive
  generate_audio: true,
  output_format: "mp4", // mp4 or mov
};

const jobId = process.env.JOB_ID || `seedance26-t2v-${randomUUID()}`;
const webhookUrl = process.env.HOTAPI_WEBHOOK_URL || undefined;
console.log(`JOB_ID=${jobId}`);

const client = new HotAPI(); // reads HOTAPI_API_KEY

try {
  const queued = await client.generate(MODEL, INPUT, {
    idempotencyKey: jobId,
    webhookUrl,
  });
  console.log(`Task ${queued.id} ${queued.status}, estimated credits: ${queued.estimated_credits_cost}`);

  const task = await client.tasks.wait(queued.id, {
    timeoutMs: 1_800_000,
    pollIntervalMs: 5_000,
  });
  const url = getTaskUrl(task);
  if (!url) throw new Error(`Task ${task.id} returned no video URL`);

  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`Download failed: HTTP ${response.status}`);
  await pipeline(
    Readable.fromWeb(response.body as ReadableStream),
    createWriteStream("seedance_2_6_t2v.mp4"),
  );
  console.log("Saved seedance_2_6_t2v.mp4");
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
