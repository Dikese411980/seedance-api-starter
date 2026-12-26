import { describe, expect, test } from "bun:test";
import {
  calculateMeteredTokensPlusOneFrame,
  calculateVideoTokens,
  estimateBatchPipelines,
  estimateCatalogList,
  estimateHotapiPayg,
  resolveDimensions,
  type ModelEstimate,
} from "./estimator.ts";

function byModel(items: ModelEstimate[]): Record<string, ModelEstimate> {
  return Object.fromEntries(items.map((item) => [item.model, item]));
}

describe("Seedance 2.5 vs 2.6 / 2.6 Flash Token & Budget Estimator", () => {
  test("verifies published no-video catalog list table (5s 16:9)", () => {
    const r720 = byModel(estimateCatalogList({ resolution: "720p", outputDuration: 5 }));
    expect(Object.keys(r720)).toEqual(["seedance-2.6", "seedance-2.6-flash"]);
    expect(r720["seedance-2.6"].tokensPerClip).toBe(108_000);
    expect(r720["seedance-2.6"].meteredTokensPlusOneFrame).toBe(108_900);
    expect(Number((r720["seedance-2.6"].usdPerClip ?? 0).toFixed(3))).toBe(1.22);
    expect(Number((r720["seedance-2.6-flash"].usdPerClip ?? 0).toFixed(3))).toBe(0.799);

    const r1080 = byModel(estimateCatalogList({ resolution: "1080p", outputDuration: 5 }));
    expect(r1080["seedance-2.6"].tokensPerClip).toBe(243_000);
    expect(Number((r1080["seedance-2.6"].usdPerClip ?? 0).toFixed(3))).toBe(3.013);
    expect(Number((r1080["seedance-2.6-flash"].usdPerClip ?? 0).toFixed(3))).toBe(1.993);

    const r4k = byModel(estimateCatalogList({ resolution: "4k", outputDuration: 5 }));
    expect(r4k["seedance-2.6"].tokensPerClip).toBe(972_000);
    expect(Number((r4k["seedance-2.6"].usdPerClip ?? 0).toFixed(3))).toBe(4.86);
    expect(r4k["seedance-2.6-flash"].supported).toBe(false);
  });

  test("verifies published with-video table (10s input + 10s output, 16:9)", () => {
    const r720 = byModel(estimateCatalogList({ resolution: "720p", outputDuration: 10, inputDuration: 10 }));
    expect(r720["seedance-2.6"].tokensPerClip).toBe(432_000);
    expect(Number((r720["seedance-2.6"].usdPerClip ?? 0).toFixed(2))).toBe(2.94);
    expect(Number((r720["seedance-2.6-flash"].usdPerClip ?? 0).toFixed(2))).toBe(1.94);

    const r1080 = byModel(estimateCatalogList({ resolution: "1080p", outputDuration: 10, inputDuration: 10 }));
    expect(r1080["seedance-2.6"].tokensPerClip).toBe(972_000);
    expect(Number((r1080["seedance-2.6"].usdPerClip ?? 0).toFixed(2))).toBe(7.19);
    expect(Number((r1080["seedance-2.6-flash"].usdPerClip ?? 0).toFixed(2))).toBe(4.86);

    const r4k = byModel(estimateCatalogList({ resolution: "4k", outputDuration: 10, inputDuration: 10 }));
    expect(r4k["seedance-2.6"].tokensPerClip).toBe(3_888_000);
    expect(Number((r4k["seedance-2.6"].usdPerClip ?? 0).toFixed(2))).toBe(12.05);
  });

  test("verifies official dimensions across all aspect ratios", () => {
    expect(resolveDimensions("720p", "4:3")).toEqual([1112, 834]);
    expect(resolveDimensions("720p", "3:4")).toEqual([834, 1112]);
    expect(resolveDimensions("720p", "1:1")).toEqual([960, 960]);
    expect(resolveDimensions("720p", "9:16")).toEqual([720, 1280]);
    expect(resolveDimensions("720p", "21:9")).toEqual([1470, 630]);

    const r21_9 = byModel(estimateCatalogList({ resolution: "720p", ratio: "21:9", outputDuration: 5 }));
    expect(r21_9["seedance-2.6"].tokensPerClip).toBeCloseTo(108_527.34375, 4);

    expect(resolveDimensions("1080p", "4:3")).toEqual([1664, 1248]);
    expect(resolveDimensions("1080p", "21:9")).toEqual([2206, 946]);
    expect(resolveDimensions("480p", "4:3")).toEqual([752, 560]);
    expect(resolveDimensions("4k", "4:3")).toEqual([3328, 2496]);
    expect(resolveDimensions("4k", "21:9")).toEqual([4412, 1892]);
  });

  test("verifies live HotAPI PAYG rates and 2.5 input-video billing", () => {
    const cat480 = byModel(estimateCatalogList({ resolution: "480p", outputDuration: 5 }));
    expect(cat480["seedance-2.6"].supported).toBe(false);
    expect(cat480["seedance-2.6-flash"].supported).toBe(false);

    const payg480 = byModel(estimateHotapiPayg({ resolution: "480p", outputDuration: 5 }));
    expect(payg480["seedance-2.6-spicy"].supported).toBe(false);
    expect(payg480["seedance-2.6-flash-spicy"].usdPerClip).toBeCloseTo(0.4, 4);
    expect(payg480["seedance-2.5-spicy"].usdPerClip).toBeCloseTo(1.028, 4);
    expect(payg480["seedance-2.5-flash-spicy"].usdPerClip).toBeCloseTo(0.68, 4);
    expect(payg480["seedance-2.0-spicy"].usdPerClip).toBeCloseTo(0.7, 4);
    expect(payg480["seedance-2.0-fast-spicy"].usdPerClip).toBeCloseTo(0.265, 4);
    expect(payg480["seedance-2.0-mini-spicy"].usdPerClip).toBeCloseTo(0.15, 4);

    const paygEdit = byModel(estimateHotapiPayg({ resolution: "720p", outputDuration: 10, inputDuration: 10 }));
    expect(paygEdit["seedance-2.6-spicy"].usdPerClip).toBeCloseTo(20 * 0.51, 4);
    expect(paygEdit["seedance-2.6-flash-spicy"].usdPerClip).toBeCloseTo(20 * 0.164, 4);
    expect(paygEdit["seedance-2.5-spicy"].usdPerClip).toBeCloseTo(20 * 0.4624, 4);
    expect(paygEdit["seedance-2.5-flash-spicy"].usdPerClip).toBeCloseTo(20 * 0.304, 4);
  });

  test("separates 2.6 list-vs-list and PAYG-vs-PAYG 100-clip batch pipelines", () => {
    const batches = estimateBatchPipelines({ clips: 100, outputDuration: 5, approvalRate: 0.25 });
    const listRows = Object.fromEntries(batches.catalogListPipelines.map((r) => [r.pipeline, r]));
    const paygRows = Object.fromEntries(batches.hotapiPaygPipelines.map((r) => [r.pipeline, r]));

    expect(listRows["2.6 Flash list 720p sweep + 2.6 Flash list 1080p finals"].totalUsd).toBeCloseTo(129.74, 2);
    expect(listRows["2.6 Flash list native 1080p all clips"].totalUsd).toBeCloseTo(199.26, 2);
    expect(listRows["2.6 flagship list 720p sweep + 2.6 1080p finals"].totalUsd).toBeCloseTo(197.37, 2);
    expect(listRows["2.6 flagship list native 1080p all clips"].totalUsd).toBeCloseTo(301.32, 2);

    expect(paygRows["2.5 480p draft + Video Enhancer 1080p"].totalUsd).toBeCloseTo(111.55, 2);
    expect(paygRows["2.0 Mini 480p sweep + 2.5 1080p finals"].totalUsd).toBeCloseTo(157.15, 2);
    expect(paygRows["2.5 480p draft + 2.5 draft-to-video 1080p"].totalUsd).toBeCloseTo(244.95, 2);
    expect(paygRows["2.5 native 1080p all clips"].totalUsd).toBeCloseTo(568.6, 2);
  });

  test("validates token formula and +1 frame nuance", () => {
    expect(calculateVideoTokens(1280, 720, 5, 0)).toBe(108_000);
    expect(calculateMeteredTokensPlusOneFrame(1280, 720, 5, 0)).toBe(108_900);
    expect(() => calculateVideoTokens(1280, 720, 0, 0)).toThrow();
    expect(() => calculateVideoTokens(1280, 720, 5, -1)).toThrow();
  });
});
