// Seedance 2.5 text-to-video starter using the official hotapi-sdk.
// Targets live `seedance-2.5-spicy/text-to-video` today.
// Seedance 2.6 / 2.6 Flash API rollout is pending; swap `MODEL` (and use >=720p) once live.
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream } from "node:stream/web";
import { HotAPI, TaskFailedError, TaskTimeoutError, getTaskUrl } from "hotapi-sdk";

// Live today on HotAPI. Swap this constant once Seedance 2.6 endpoints open.
const MODEL = "seedance-2.5-spicy/text-to-video";

const INPUT = {
  prompt: "Slow tracking shot across a sunlit coastal boardwalk at dusk, ocean mist catching warm streetlights",
  duration_seconds: 5, // 4-30
  resolution: "720p",  // 2.5 supports 480p, 720p, 1080p, 4k (2.6 starts at 720p)
  ratio: "16:9",
  generate_audio: true,
  output_format: "mp4",
};

const jobId = process.env.JOB_ID || `seedance-t2v-${randomUUID()}`;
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
    createWriteStream("seedance_2_5_t2v.mp4"),
  );
  console.log("Saved seedance_2_5_t2v.mp4");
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
