// Seedance 2.5 480p draft -> 1080p finalize workflow on HotAPI.
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream } from "node:stream/web";
import { HotAPI, TaskFailedError, TaskTimeoutError, getTaskUrl } from "hotapi-sdk";

const DRAFT_MODEL = "seedance-2.5-spicy/text-to-video";
const FINALIZE_MODEL = "seedance-2.5-spicy/draft-to-video";

async function downloadMp4(url: string, filename: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`Download failed: HTTP ${response.status}`);
  await pipeline(Readable.fromWeb(response.body as ReadableStream), createWriteStream(filename));
}

const jobId = process.env.JOB_ID || `seedance-draft-${randomUUID()}`;
console.log(`JOB_ID=${jobId}`);

const client = new HotAPI();

try {
  const draftQueued = await client.generate(
    DRAFT_MODEL,
    {
      prompt: "A vintage courier bike weaves through neon rain puddles, low tracking shot",
      duration_seconds: 5,
      resolution: "480p",
      ratio: "16:9",
      draft: true,
      generate_audio: true,
    },
    { idempotencyKey: `${jobId}-draft` },
  );
  const draftTask = await client.tasks.wait(draftQueued.id, { timeoutMs: 1_800_000, pollIntervalMs: 5_000 });
  const draftUrl = getTaskUrl(draftTask);
  if (!draftUrl) throw new Error(`Draft ${draftTask.id} returned no URL`);
  await downloadMp4(draftUrl, "draft_480p.mp4");
  console.log("Saved draft_480p.mp4");

  const finalQueued = await client.generate(
    FINALIZE_MODEL,
    {
      draft_task_id: draftTask.id,
      resolution: "1080p",
      output_format: "mp4",
    },
    { idempotencyKey: `${jobId}-final` },
  );
  const finalTask = await client.tasks.wait(finalQueued.id, { timeoutMs: 1_800_000, pollIntervalMs: 5_000 });
  const finalUrl = getTaskUrl(finalTask);
  if (!finalUrl) throw new Error(`Finalize ${finalTask.id} returned no URL`);
  await downloadMp4(finalUrl, "final_1080p.mp4");
  console.log("Saved final_1080p.mp4");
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
