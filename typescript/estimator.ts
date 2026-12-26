/**
 * Seedance 2.5 vs 2.6 / 2.6 Flash Token & Budget Estimator CLI.
 *
 * Published simplified token formula:
 *   tokens = (output_width * output_height * 24 * total_duration) / 1024
 * Actual metered frames include +1 frame:
 *   metered_tokens = floor(((total_duration * 24) + 1) * output_width * output_height / 1024)
 *
 * Pricing separation:
 *   A. Seedance 2.6 vs 2.6 Flash Published Catalog List Estimates (+5.3%-6.4% vs 2.5 list)
 *   B. Live HotAPI PAYG Budget Estimates (1000 credits = $1)
 */

export const FPS = 24;
export const CREDITS_PER_USD = 1000;

/**
 * Pixel dimensions per resolution and aspect ratio:
 * - 480p, 720p, 1080p match the published Seedance dimension table (480p is dropped in 2.6;
 *   live Seedance 2.5 16:9 480p uses 854x480).
 * - 4k 16:9 (3840x2160) matches the official 2.6 catalog; non-16:9 4k dimensions are
 *   2x extrapolated from the official 1080p dimensions.
 */
export const DIMENSIONS_BY_RESOLUTION: Record<Resolution, Record<AspectRatio, [number, number]>> = {
  "480p": {
    "16:9": [864, 496],
    "4:3": [752, 560],
    "1:1": [640, 640],
    "3:4": [560, 752],
    "9:16": [496, 864],
    "21:9": [992, 432],
  },
  "720p": {
    "16:9": [1280, 720],
    "4:3": [1112, 834],
    "1:1": [960, 960],
    "3:4": [834, 1112],
    "9:16": [720, 1280],
    "21:9": [1470, 630],
  },
  "1080p": {
    "16:9": [1920, 1080],
    "4:3": [1664, 1248],
    "1:1": [1440, 1440],
    "3:4": [1248, 1664],
    "9:16": [1080, 1920],
    "21:9": [2206, 946],
  },
  "4k": {
    "16:9": [3840, 2160],
    "4:3": [3328, 2496],
    "1:1": [2880, 2880],
    "3:4": [2496, 3328],
    "9:16": [2160, 3840],
    "21:9": [4412, 1892],
  },
};

export const SEEDANCE_2_6_TOKEN_RATES_USD_PER_M: Record<
  "seedance-2.6" | "seedance-2.6-flash",
  {
    no_video: Partial<Record<Exclude<Resolution, "480p">, number>>;
    with_video: Partial<Record<Exclude<Resolution, "480p">, number>>;
  }
> = {
  "seedance-2.6": {
    no_video: { "720p": 11.3, "1080p": 12.4, "4k": 5.0 },
    with_video: { "720p": 6.8, "1080p": 7.4, "4k": 3.1 },
  },
  "seedance-2.6-flash": {
    no_video: { "720p": 7.4, "1080p": 8.2 },
    with_video: { "720p": 4.5, "1080p": 5.0 },
  },
};

export const LIVE_HOTAPI_USD_PER_SEC: Record<string, Partial<Record<Resolution | "2k", number>>> = {
  "seedance-2.6-spicy": {
    "720p": 0.51,
    "1080p": 1.25,
    "4k": 2.03,
  },
  "seedance-2.6-flash-spicy": {
    "480p": 0.08,
    "720p": 0.164,
    "1080p": 0.33,
  },
  "seedance-2.5-spicy": {
    "480p": 0.2056,
    "720p": 0.4624,
    "1080p": 1.1372,
    "4k": 1.8272,
  },
  "seedance-2.5-flash-spicy": {
    "480p": 0.136,
    "720p": 0.304,
  },
  "seedance-2.0-spicy": {
    "480p": 0.14,
    "720p": 0.304,
    "1080p": 0.748,
    "4k": 1.556,
  },
  "seedance-2.0-fast-spicy": {
    "480p": 0.053,
    "720p": 0.113,
  },
  "seedance-2.0-mini-spicy": {
    "480p": 0.03,
    "720p": 0.06,
  },
  "video-enhancer-spicy": {
    "1080p": 0.07,
    "2k": 0.14,
    "4k": 0.28,
  },
};

export const CANONICAL_MODEL_IDS: Record<string, string> = {
  "seedance-2.6": "dreamina-seedance-2-6-261215",
  "seedance-2.6-flash": "dreamina-seedance-2-6-flash-261215",
  "seedance-2.6-spicy": "seedance-2.6-spicy",
  "seedance-2.6-flash-spicy": "seedance-2.6-flash-spicy",
  "seedance-2.5-spicy": "seedance-2.5-spicy",
  "seedance-2.5-flash-spicy": "seedance-2.5-flash-spicy",
  "seedance-2.0-spicy": "seedance-2.0-spicy",
  "seedance-2.0-fast-spicy": "seedance-2.0-fast-spicy",
  "seedance-2.0-mini-spicy": "seedance-2.0-mini-spicy",
  "video-enhancer-spicy": "video-enhancer-spicy",
};

export interface ModelEstimate {
  model: string;
  catalogId: string;
  pricingTier: "catalog_list" | "hotapi_payg";
  status: "pending_api" | "live_hotapi";
  resolution: Resolution;
  supported: boolean;
  width: number;
  height: number;
  tokensPerClip: number | null;
  meteredTokensPlusOneFrame: number | null;
  usdPerMillionTokens: number | null;
  usdPerClip: number | null;
  usdPerOutputSecond: number | null;
  batchUsd: number | null;
  hotapiCreditsPerClip: number | null;
  notes: string;
}

export interface EstimateOptions {
  resolution?: Resolution;
  outputDuration?: number;
  inputDuration?: number;
  ratio?: AspectRatio;
  clips?: number;
  width?: number;
  height?: number;
}

export function normalizeResolution(resolution: string): Resolution {
  const norm = resolution.trim().toLowerCase();
  if (norm !== "480p" && norm !== "720p" && norm !== "1080p" && norm !== "4k") {
    throw new RangeError(`Unsupported resolution '${resolution}'. Choose 480p, 720p, 1080p, or 4k.`);
  }
  return norm;
}

export function resolveDimensions(
  resolution: Resolution,
  ratio: AspectRatio = "16:9",
  width?: number,
  height?: number,
): [number, number] {
  if ((width !== undefined) !== (height !== undefined)) {
    throw new RangeError("Specify both --width and --height together, or omit both.");
  }
  if (width !== undefined && height !== undefined) {
    if (width <= 0 || height <= 0) {
      throw new RangeError("width and height must be positive integers.");
    }
    return [width, height];
  }
  const table = DIMENSIONS_BY_RESOLUTION[resolution];
  const dims = table[ratio];
  if (!dims) {
    throw new RangeError(`Unsupported ratio '${ratio}'.`);
  }
  return dims;
}

export function calculateVideoTokens(
  width: number,
  height: number,
  outputDuration: number,
  inputDuration = 0,
  fps = FPS,
): number {
  if (outputDuration <= 0) throw new RangeError("outputDuration must be > 0.");
  if (inputDuration < 0) throw new RangeError("inputDuration must be >= 0.");
  return (width * height * fps * (outputDuration + inputDuration)) / 1024;
}

export function calculateMeteredTokensPlusOneFrame(
  width: number,
  height: number,
  outputDuration: number,
  inputDuration = 0,
  fps = FPS,
): number {
  if (outputDuration <= 0) throw new RangeError("outputDuration must be > 0.");
  if (inputDuration < 0) throw new RangeError("inputDuration must be >= 0.");
  return Math.floor((((outputDuration + inputDuration) * fps + 1) * width * height) / 1024);
}

export function estimateCatalogList(opts: EstimateOptions = {}): ModelEstimate[] {
  const resolution = normalizeResolution(opts.resolution ?? "720p");
  const outputDuration = opts.outputDuration ?? 5;
  const inputDuration = opts.inputDuration ?? 0;
  const ratio = opts.ratio ?? "16:9";
  const clips = opts.clips ?? 1;
  if (clips <= 0) throw new RangeError("clips must be >= 1.");

  const dims = resolveDimensions(resolution, ratio, opts.width, opts.height);
  const hasVideoInput = inputDuration > 0;
  const modeKey = hasVideoInput ? "with_video" : "no_video";
  const tokensPerClip = calculateVideoTokens(dims[0], dims[1], outputDuration, inputDuration);
  const meteredTokens = calculateMeteredTokensPlusOneFrame(dims[0], dims[1], outputDuration, inputDuration);

  const results: ModelEstimate[] = [];

  for (const modelKey of ["seedance-2.6", "seedance-2.6-flash"] as const) {
    if (resolution === "480p") {
      results.push({
        model: modelKey,
        catalogId: CANONICAL_MODEL_IDS[modelKey],
        pricingTier: "catalog_list",
        status: "pending_api",
        resolution,
        supported: false,
        width: dims[0],
        height: dims[1],
        tokensPerClip: null,
        meteredTokensPlusOneFrame: null,
        usdPerMillionTokens: null,
        usdPerClip: null,
        usdPerOutputSecond: null,
        batchUsd: null,
        hotapiCreditsPerClip: null,
        notes: "480p was dropped in Seedance 2.6; minimum resolution is 720p.",
      });
      continue;
    }

    const rateTable = SEEDANCE_2_6_TOKEN_RATES_USD_PER_M[modelKey][modeKey];
    const usdPerM = rateTable[resolution];
    if (usdPerM === undefined) {
      results.push({
        model: modelKey,
        catalogId: CANONICAL_MODEL_IDS[modelKey],
        pricingTier: "catalog_list",
        status: "pending_api",
        resolution,
        supported: false,
        width: dims[0],
        height: dims[1],
        tokensPerClip,
        meteredTokensPlusOneFrame: meteredTokens,
        usdPerMillionTokens: null,
        usdPerClip: null,
        usdPerOutputSecond: null,
        batchUsd: null,
        hotapiCreditsPerClip: null,
        notes: `${modelKey} supports 720p/1080p only (no ${resolution}).`,
      });
      continue;
    }

    const usdClip = (tokensPerClip / 1_000_000) * usdPerM;
    results.push({
      model: modelKey,
      catalogId: CANONICAL_MODEL_IDS[modelKey],
      pricingTier: "catalog_list",
      status: "pending_api",
      resolution,
      supported: true,
      width: dims[0],
      height: dims[1],
      tokensPerClip,
      meteredTokensPlusOneFrame: meteredTokens,
      usdPerMillionTokens: usdPerM,
      usdPerClip: usdClip,
      usdPerOutputSecond: usdClip / outputDuration,
      batchUsd: usdClip * clips,
      hotapiCreditsPerClip: null,
      notes: "Published catalog list rate (+5.3%-6.4% vs 2.5 list; HotAPI credits TBA).",
    });
  }

  return results;
}

export function estimateHotapiPayg(opts: EstimateOptions = {}): ModelEstimate[] {
  const resolution = normalizeResolution(opts.resolution ?? "720p");
  const outputDuration = opts.outputDuration ?? 5;
  const inputDuration = opts.inputDuration ?? 0;
  const ratio = opts.ratio ?? "16:9";
  const clips = opts.clips ?? 1;
  if (clips <= 0) throw new RangeError("clips must be >= 1.");
  if (outputDuration <= 0) throw new RangeError("outputDuration must be > 0.");
  if (inputDuration < 0) throw new RangeError("inputDuration must be >= 0.");

  const dims = resolveDimensions(resolution, ratio, opts.width, opts.height);
  const billableDuration = outputDuration + inputDuration;
  const results: ModelEstimate[] = [];

  for (const modelKey of [
    "seedance-2.6-spicy",
    "seedance-2.6-flash-spicy",
    "seedance-2.5-spicy",
    "seedance-2.5-flash-spicy",
    "seedance-2.0-spicy",
    "seedance-2.0-fast-spicy",
    "seedance-2.0-mini-spicy",
  ] as const) {
    const rates = LIVE_HOTAPI_USD_PER_SEC[modelKey];
    const usdPerSec = rates[resolution];
    if (usdPerSec === undefined) {
      results.push({
        model: modelKey,
        catalogId: CANONICAL_MODEL_IDS[modelKey],
        pricingTier: "hotapi_payg",
        status: "live_hotapi",
        resolution,
        supported: false,
        width: dims[0],
        height: dims[1],
        tokensPerClip: null,
        meteredTokensPlusOneFrame: null,
        usdPerMillionTokens: null,
        usdPerClip: null,
        usdPerOutputSecond: null,
        batchUsd: null,
        hotapiCreditsPerClip: null,
        notes: `Supported resolutions: ${Object.keys(rates).join(", ")}.`,
      });
      continue;
    }

    const isInPlusOut = modelKey.startsWith("seedance-2.5") || modelKey.startsWith("seedance-2.6");
    const effectiveSeconds = isInPlusOut ? billableDuration : outputDuration;
    const usdClip = usdPerSec * effectiveSeconds;
    const note =
      inputDuration > 0
        ? isInPlusOut
          ? `Live HotAPI PAYG rate (1000 credits = $1). Billed over input+output (${inputDuration}s + ${outputDuration}s).`
          : "Live HotAPI PAYG rate (1000 credits = $1). 2.0 video-ref billing depends on model input rules."
        : "Live HotAPI PAYG rate (1000 credits = $1).";

    results.push({
      model: modelKey,
      catalogId: CANONICAL_MODEL_IDS[modelKey],
      pricingTier: "hotapi_payg",
      status: "live_hotapi",
      resolution,
      supported: true,
      width: dims[0],
      height: dims[1],
      tokensPerClip: null,
      meteredTokensPlusOneFrame: null,
      usdPerMillionTokens: null,
      usdPerClip: usdClip,
      usdPerOutputSecond: usdClip / outputDuration,
      batchUsd: usdClip * clips,
      hotapiCreditsPerClip: Math.round(usdClip * CREDITS_PER_USD),
      notes: note,
    });
  }

  return results;
}

export interface PipelineEstimate {
  pipeline: string;
  status: "live_hotapi" | "pending_api";
  draftClips: number;
  finalClips: number;
  totalUsd: number;
}

export function estimateBatchPipelines(opts: {
  clips?: number;
  outputDuration?: number;
  approvalRate?: number;
  ratio?: AspectRatio;
} = {}): {
  catalogListPipelines: PipelineEstimate[];
  hotapiPaygPipelines: PipelineEstimate[];
} {
  const clips = opts.clips ?? 100;
  const outputDuration = opts.outputDuration ?? 5;
  const approvalRate = opts.approvalRate ?? 0.25;
  const ratio = opts.ratio ?? "16:9";
  if (clips <= 0) throw new RangeError("clips must be >= 1.");
  if (approvalRate <= 0 || approvalRate > 1) throw new RangeError("approvalRate must be in (0, 1].");

  const approved = Math.max(1, Math.ceil(clips * approvalRate));
  const [w1080, h1080] = DIMENSIONS_BY_RESOLUTION["1080p"][ratio];
  const [w720, h720] = DIMENSIONS_BY_RESOLUTION["720p"][ratio];
  const tokens1080 = calculateVideoTokens(w1080, h1080, outputDuration);
  const tokens720 = calculateVideoTokens(w720, h720, outputDuration);

  const list26f720 =
    (tokens720 / 1_000_000) *
    (SEEDANCE_2_6_TOKEN_RATES_USD_PER_M["seedance-2.6-flash"].no_video["720p"] ?? 0);
  const list26f1080 =
    (tokens1080 / 1_000_000) *
    (SEEDANCE_2_6_TOKEN_RATES_USD_PER_M["seedance-2.6-flash"].no_video["1080p"] ?? 0);
  const list26_720 =
    (tokens720 / 1_000_000) *
    (SEEDANCE_2_6_TOKEN_RATES_USD_PER_M["seedance-2.6"].no_video["720p"] ?? 0);
  const list26_1080 =
    (tokens1080 / 1_000_000) *
    (SEEDANCE_2_6_TOKEN_RATES_USD_PER_M["seedance-2.6"].no_video["1080p"] ?? 0);

  const payg25_480 = (LIVE_HOTAPI_USD_PER_SEC["seedance-2.5-spicy"]["480p"] ?? 0) * outputDuration;
  const payg25_1080 = (LIVE_HOTAPI_USD_PER_SEC["seedance-2.5-spicy"]["1080p"] ?? 0) * outputDuration;
  const paygEnh1080 = (LIVE_HOTAPI_USD_PER_SEC["video-enhancer-spicy"]["1080p"] ?? 0) * outputDuration;
  const payg20Mini480 = (LIVE_HOTAPI_USD_PER_SEC["seedance-2.0-mini-spicy"]["480p"] ?? 0) * outputDuration;

  const round2 = (n: number) => Math.round((n + 1e-9) * 100) / 100;

  return {
    catalogListPipelines: [
      {
        pipeline: "2.6 Flash list 720p sweep + 2.6 Flash list 1080p finals",
        status: "pending_api",
        draftClips: clips,
        finalClips: approved,
        totalUsd: round2(clips * list26f720 + approved * list26f1080),
      },
      {
        pipeline: "2.6 Flash list native 1080p all clips",
        status: "pending_api",
        draftClips: 0,
        finalClips: clips,
        totalUsd: round2(clips * list26f1080),
      },
      {
        pipeline: "2.6 flagship list 720p sweep + 2.6 1080p finals",
        status: "pending_api",
        draftClips: clips,
        finalClips: approved,
        totalUsd: round2(clips * list26_720 + approved * list26_1080),
      },
      {
        pipeline: "2.6 flagship list native 1080p all clips",
        status: "pending_api",
        draftClips: 0,
        finalClips: clips,
        totalUsd: round2(clips * list26_1080),
      },
    ],
    hotapiPaygPipelines: [
      {
        pipeline: "2.5 480p draft + Video Enhancer 1080p",
        status: "live_hotapi",
        draftClips: clips,
        finalClips: approved,
        totalUsd: round2(clips * payg25_480 + approved * paygEnh1080),
      },
      {
        pipeline: "2.0 Mini 480p sweep + 2.5 1080p finals",
        status: "live_hotapi",
        draftClips: clips,
        finalClips: approved,
        totalUsd: round2(clips * payg20Mini480 + approved * payg25_1080),
      },
      {
        pipeline: "2.5 480p draft + 2.5 draft-to-video 1080p",
        status: "live_hotapi",
        draftClips: clips,
        finalClips: approved,
        totalUsd: round2(clips * payg25_480 + approved * payg25_1080),
      },
      {
        pipeline: "2.5 native 1080p all clips",
        status: "live_hotapi",
        draftClips: 0,
        finalClips: clips,
        totalUsd: round2(clips * payg25_1080),
      },
    ],
  };
}

function parseCliArgs(argv: string[]) {
  let resolution: Resolution = "720p";
  let duration = 5;
  let inputDuration = 0;
  let ratio: AspectRatio = "16:9";
  let clips = 1;
  let approvalRate = 0.25;
  let width: number | undefined;
  let height: number | undefined;
  let json = false;
  let pipelines = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new RangeError(`Missing value for ${arg}`);
      return argv[++i];
    };
    if (arg === "--resolution") resolution = normalizeResolution(next());
    else if (arg === "--duration") duration = Number(next());
    else if (arg === "--input-duration") inputDuration = Number(next());
    else if (arg === "--ratio") ratio = next() as AspectRatio;
    else if (arg === "--clips") clips = Number(next());
    else if (arg === "--approval-rate") approvalRate = Number(next());
    else if (arg === "--width") width = Number(next());
    else if (arg === "--height") height = Number(next());
    else if (arg === "--json") json = true;
    else if (arg === "--pipelines") pipelines = true;
    else if (arg === "--help" || arg === "-h") {
      console.log(
        "Usage: estimator.ts [--resolution 480p|720p|1080p|4k] [--duration 5] [--input-duration 0] [--ratio 16:9|4:3|1:1|3:4|9:16|21:9] [--clips 1] [--approval-rate 0.25] [--pipelines] [--json]",
      );
      process.exit(0);
    } else {
      throw new RangeError(`Unknown argument: ${arg}`);
    }
  }
  return { resolution, duration, inputDuration, ratio, clips, approvalRate, width, height, json, pipelines };
}

function printSection(title: string, estimates: ModelEstimate[]) {
  console.log(title);
  for (const item of estimates) {
    if (!item.supported) {
      console.log(`${item.model.padEnd(26)} ${item.status.padEnd(14)} ${item.resolution.padEnd(6)} N/A (${item.notes})`);
    } else {
      const tok = item.tokensPerClip !== null ? Math.round(item.tokensPerClip).toLocaleString("en-US") : "per-sec";
      console.log(
        `${item.model.padEnd(26)} ${item.status.padEnd(14)} ${item.resolution.padEnd(6)} ${tok.padStart(10)} $${(item.usdPerClip ?? 0).toFixed(3)}/clip $${(item.batchUsd ?? 0).toFixed(2)} batch`,
      );
    }
  }
}

if (import.meta.main) {
  try {
    const args = parseCliArgs(process.argv.slice(2));
    const catalogListEstimates = estimateCatalogList({
      resolution: args.resolution,
      outputDuration: args.duration,
      inputDuration: args.inputDuration,
      ratio: args.ratio,
      clips: args.clips,
      width: args.width,
      height: args.height,
    });
    const hotapiPaygEstimates = estimateHotapiPayg({
      resolution: args.resolution,
      outputDuration: args.duration,
      inputDuration: args.inputDuration,
      ratio: args.ratio,
      clips: args.clips,
      width: args.width,
      height: args.height,
    });
    const pipelineRows = args.pipelines
      ? estimateBatchPipelines({
          clips: args.clips,
          outputDuration: args.duration,
          approvalRate: args.approvalRate,
          ratio: args.ratio,
        })
      : undefined;

    if (args.json) {
      console.log(
        JSON.stringify(
          { inputs: args, catalogListEstimates, hotapiPaygEstimates, pipelines: pipelineRows },
          null,
          2,
        ),
      );
    } else {
      console.log(
        `Seedance Token & Budget Estimator | ratio=${args.ratio} clips=${args.clips} output=${args.duration}s input=${args.inputDuration}s`,
      );
      console.log();
      printSection("A. Seedance 2.6 vs 2.6 Flash Published Catalog List Estimates (+5.3%-6.4% vs 2.5 list)", catalogListEstimates);
      console.log();
      printSection("B. Live HotAPI PAYG Budget Estimate (1000 credits = $1)", hotapiPaygEstimates);
      if (pipelineRows) {
        console.log("\nBatch Pipelines — A. Seedance 2.6 vs 2.6 Flash Published List:");
        for (const row of pipelineRows.catalogListPipelines) {
          console.log(`${row.pipeline.padEnd(56)} ${row.status.padEnd(15)} $${row.totalUsd.toFixed(2)}`);
        }
        console.log("\nBatch Pipelines — B. Live HotAPI PAYG Workflows Today:");
        for (const row of pipelineRows.hotapiPaygPipelines) {
          console.log(`${row.pipeline.padEnd(56)} ${row.status.padEnd(15)} $${row.totalUsd.toFixed(2)}`);
        }
      }
    }
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  }
}
