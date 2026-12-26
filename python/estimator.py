"""Seedance 2.5 vs 2.6 / 2.6 Flash Token & Budget Estimator CLI.

Published simplified token formula:
    tokens = (output_width * output_height * 24 * total_duration) / 1024
Actual metered frames include +1 frame:
    metered_tokens = floor(((total_duration * 24) + 1) * output_width * output_height / 1024)
where:
    total_duration = output_duration                (no video input)
    total_duration = input_duration + output_duration (with video input)

Pricing separation:
  A. Seedance 2.6 vs 2.6 Flash Published Catalog List Estimates (`catalog_list_estimates`):
     Uses published 2.6 / 2.6 Flash token list rates (API rollout pending; +5.3%-6.4% over 2.5 list).
  B. Live HotAPI PAYG Budget Estimates (`hotapi_payg_estimates`):
     Uses live HotAPI pay-as-you-go rates (1000 credits = $1 USD) for 2.6 / 2.6 Flash / 2.5 / 2.0 / Video Enhancer.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from dataclasses import asdict, dataclass
from typing import Any

FPS = 24
CREDITS_PER_USD = 1000

# Pixel dimensions per resolution and aspect ratio:
# - 480p, 720p, 1080p match the published Seedance dimension table (480p is dropped in 2.6;
#   note live Seedance 2.5 16:9 480p uses 854x480).
# - 4k 16:9 (3840x2160) matches the official 2.6 catalog; non-16:9 4k dimensions are
#   2x extrapolated from the official 1080p dimensions.
DIMENSIONS_BY_RESOLUTION: dict[str, dict[str, tuple[int, int]]] = {
    "480p": {
        "16:9": (864, 496),
        "4:3": (752, 560),
        "1:1": (640, 640),
        "3:4": (560, 752),
        "9:16": (496, 864),
        "21:9": (992, 432),
    },
    "720p": {
        "16:9": (1280, 720),
        "4:3": (1112, 834),
        "1:1": (960, 960),
        "3:4": (834, 1112),
        "9:16": (720, 1280),
        "21:9": (1470, 630),
    },
    "1080p": {
        "16:9": (1920, 1080),
        "4:3": (1664, 1248),
        "1:1": (1440, 1440),
        "3:4": (1248, 1664),
        "9:16": (1080, 1920),
        "21:9": (2206, 946),
    },
    "4k": {
        "16:9": (3840, 2160),
        "4:3": (3328, 2496),
        "1:1": (2880, 2880),
        "3:4": (2496, 3328),
        "9:16": (2160, 3840),
        "21:9": (4412, 1892),
    },
}

# Published Seedance 2.6 / 2.6 Flash catalog list rates in USD per 1M video tokens.
SEEDANCE_2_6_TOKEN_RATES_USD_PER_M: dict[str, dict[str, dict[str, float]]] = {
    "seedance-2.6": {
        "no_video": {"720p": 11.3, "1080p": 12.4, "4k": 5.0},
        "with_video": {"720p": 6.8, "1080p": 7.4, "4k": 3.1},
    },
    "seedance-2.6-flash": {
        "no_video": {"720p": 7.4, "1080p": 8.2},
        "with_video": {"720p": 4.5, "1080p": 5.0},
    },
}

# Live HotAPI PAYG rates in USD per billable second (1000 credits = $1 USD).
LIVE_HOTAPI_USD_PER_SEC: dict[str, dict[str, float]] = {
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
        "480p": 0.030,
        "720p": 0.060,
    },
    "video-enhancer-spicy": {
        "1080p": 0.07,
        "2k": 0.14,
        "4k": 0.28,
    },
}

CANONICAL_MODEL_IDS: dict[str, str] = {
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
}


@dataclass(frozen=True)
class ModelEstimate:
    model: str
    catalog_id: str
    pricing_tier: str  # "catalog_list" | "hotapi_payg"
    status: str        # "pending_api" | "live_hotapi"
    resolution: str
    supported: bool
    width: int
    height: int
    tokens_per_clip: float | None
    metered_tokens_plus_one_frame: int | None
    usd_per_million_tokens: float | None
    usd_per_clip: float | None
    usd_per_output_second: float | None
    batch_usd: float | None
    hotapi_credits_per_clip: int | None
    notes: str


def normalize_resolution(resolution: str) -> str:
    norm = resolution.strip().lower()
    if norm not in {"480p", "720p", "1080p", "4k"}:
        raise ValueError(f"Unsupported resolution {resolution!r}. Choose 480p, 720p, 1080p, or 4k.")
    return norm


def resolve_dimensions(
    resolution: str,
    ratio: str = "16:9",
    width: int | None = None,
    height: int | None = None,
) -> tuple[int, int]:
    if (width is None) != (height is None):
        raise ValueError("Specify both width and height together, or omit both.")
    if width is not None and height is not None:
        if width <= 0 or height <= 0:
            raise ValueError("width and height must be positive integers.")
        return width, height
    norm = normalize_resolution(resolution)
    ratios = DIMENSIONS_BY_RESOLUTION[norm]
    if ratio not in ratios:
        raise ValueError(f"Unsupported ratio {ratio!r}. Choose one of: {', '.join(sorted(ratios))}.")
    return ratios[ratio]


def calculate_video_tokens(
    width: int,
    height: int,
    output_duration: float,
    input_duration: float = 0.0,
    fps: int = FPS,
) -> float:
    """Published simplified token formula: (W * H * 24 * total_duration) / 1024."""
    if output_duration <= 0:
        raise ValueError("output_duration must be > 0.")
    if input_duration < 0:
        raise ValueError("input_duration must be >= 0.")
    total_duration = output_duration + input_duration
    return (width * height * fps * total_duration) / 1024.0


def calculate_metered_tokens_plus_one_frame(
    width: int,
    height: int,
    output_duration: float,
    input_duration: float = 0.0,
    fps: int = FPS,
) -> int:
    """Actual metered frames include +1 frame: floor(((total_duration * 24) + 1) * W * H / 1024)."""
    if output_duration <= 0:
        raise ValueError("output_duration must be > 0.")
    if input_duration < 0:
        raise ValueError("input_duration must be >= 0.")
    total_duration = output_duration + input_duration
    return math.floor(((total_duration * fps) + 1) * width * height / 1024.0)


def estimate_catalog_list(
    *,
    resolution: str = "720p",
    output_duration: float = 5.0,
    input_duration: float = 0.0,
    ratio: str = "16:9",
    clips: int = 1,
    width: int | None = None,
    height: int | None = None,
) -> list[ModelEstimate]:
    """Seedance 2.6 vs 2.6 Flash published catalog list estimates (API rollout pending)."""
    if clips <= 0:
        raise ValueError("clips must be >= 1.")
    norm_res = normalize_resolution(resolution)
    dims = resolve_dimensions(norm_res, ratio=ratio, width=width, height=height)
    has_video_input = input_duration > 0
    mode_key = "with_video" if has_video_input else "no_video"

    tokens_per_clip = calculate_video_tokens(dims[0], dims[1], output_duration, input_duration)
    metered_tokens = calculate_metered_tokens_plus_one_frame(
        dims[0], dims[1], output_duration, input_duration
    )

    results: list[ModelEstimate] = []

    for model_key in ("seedance-2.6", "seedance-2.6-flash"):
        if norm_res == "480p":
            results.append(
                ModelEstimate(
                    model=model_key,
                    catalog_id=CANONICAL_MODEL_IDS[model_key],
                    pricing_tier="catalog_list",
                    status="pending_api",
                    resolution=norm_res,
                    supported=False,
                    width=dims[0],
                    height=dims[1],
                    tokens_per_clip=None,
                    metered_tokens_plus_one_frame=None,
                    usd_per_million_tokens=None,
                    usd_per_clip=None,
                    usd_per_output_second=None,
                    batch_usd=None,
                    hotapi_credits_per_clip=None,
                    notes="480p was dropped in Seedance 2.6; minimum resolution is 720p.",
                )
            )
            continue

        rate_table = SEEDANCE_2_6_TOKEN_RATES_USD_PER_M[model_key][mode_key]
        if norm_res not in rate_table:
            results.append(
                ModelEstimate(
                    model=model_key,
                    catalog_id=CANONICAL_MODEL_IDS[model_key],
                    pricing_tier="catalog_list",
                    status="pending_api",
                    resolution=norm_res,
                    supported=False,
                    width=dims[0],
                    height=dims[1],
                    tokens_per_clip=tokens_per_clip,
                    metered_tokens_plus_one_frame=metered_tokens,
                    usd_per_million_tokens=None,
                    usd_per_clip=None,
                    usd_per_output_second=None,
                    batch_usd=None,
                    hotapi_credits_per_clip=None,
                    notes=f"{model_key} supports 720p/1080p only (no {norm_res}).",
                )
            )
            continue

        usd_per_m = rate_table[norm_res]
        usd_clip = (tokens_per_clip / 1_000_000.0) * usd_per_m
        results.append(
            ModelEstimate(
                model=model_key,
                catalog_id=CANONICAL_MODEL_IDS[model_key],
                pricing_tier="catalog_list",
                status="pending_api",
                resolution=norm_res,
                supported=True,
                width=dims[0],
                height=dims[1],
                tokens_per_clip=tokens_per_clip,
                metered_tokens_plus_one_frame=metered_tokens,
                usd_per_million_tokens=usd_per_m,
                usd_per_clip=usd_clip,
                usd_per_output_second=usd_clip / output_duration,
                batch_usd=usd_clip * clips,
                hotapi_credits_per_clip=None,
                notes="Published catalog list rate (+5.3%-6.4% vs 2.5 list; HotAPI credits TBA).",
            )
        )

    return results


def estimate_hotapi_payg(
    *,
    resolution: str = "720p",
    output_duration: float = 5.0,
    input_duration: float = 0.0,
    ratio: str = "16:9",
    clips: int = 1,
    width: int | None = None,
    height: int | None = None,
) -> list[ModelEstimate]:
    """Live HotAPI PAYG estimates (1000 credits = $1 USD) for active Seedance models."""
    if clips <= 0:
        raise ValueError("clips must be >= 1.")
    norm_res = normalize_resolution(resolution)
    dims = resolve_dimensions(norm_res, ratio=ratio, width=width, height=height)
    if output_duration <= 0:
        raise ValueError("output_duration must be > 0.")
    if input_duration < 0:
        raise ValueError("input_duration must be >= 0.")

    billable_duration = output_duration + input_duration
    results: list[ModelEstimate] = []

    for model_key in (
        "seedance-2.6-spicy",
        "seedance-2.6-flash-spicy",
        "seedance-2.5-spicy",
        "seedance-2.5-flash-spicy",
        "seedance-2.0-spicy",
        "seedance-2.0-fast-spicy",
        "seedance-2.0-mini-spicy",
    ):
        rates = LIVE_HOTAPI_USD_PER_SEC[model_key]
        if norm_res not in rates:
            results.append(
                ModelEstimate(
                    model=model_key,
                    catalog_id=CANONICAL_MODEL_IDS[model_key],
                    pricing_tier="hotapi_payg",
                    status="live_hotapi",
                    resolution=norm_res,
                    supported=False,
                    width=dims[0],
                    height=dims[1],
                    tokens_per_clip=None,
                    metered_tokens_plus_one_frame=None,
                    usd_per_million_tokens=None,
                    usd_per_clip=None,
                    usd_per_output_second=None,
                    batch_usd=None,
                    hotapi_credits_per_clip=None,
                    notes=f"Supported resolutions: {', '.join(rates.keys())}.",
                )
            )
            continue

        usd_per_sec = rates[norm_res]
        is_in_plus_out = model_key.startswith("seedance-2.5") or model_key.startswith("seedance-2.6")
        effective_seconds = billable_duration if is_in_plus_out else output_duration
        usd_clip = usd_per_sec * effective_seconds
        note = "Live HotAPI PAYG rate (1000 credits = $1)."
        if input_duration > 0:
            if is_in_plus_out:
                note += f" Billed over input+output ({input_duration:g}s + {output_duration:g}s)."
            else:
                note += " 2.0 video-ref billing depends on model input rules."

        results.append(
            ModelEstimate(
                model=model_key,
                catalog_id=CANONICAL_MODEL_IDS[model_key],
                pricing_tier="hotapi_payg",
                status="live_hotapi",
                resolution=norm_res,
                supported=True,
                width=dims[0],
                height=dims[1],
                tokens_per_clip=None,
                metered_tokens_plus_one_frame=None,
                usd_per_million_tokens=None,
                usd_per_clip=usd_clip,
                usd_per_output_second=usd_clip / output_duration,
                batch_usd=usd_clip * clips,
                hotapi_credits_per_clip=round(usd_clip * CREDITS_PER_USD),
                notes=note,
            )
        )

    return results


def estimate_batch_pipelines(
    *,
    clips: int = 100,
    output_duration: float = 5.0,
    approval_rate: float = 0.25,
    ratio: str = "16:9",
) -> dict[str, list[dict[str, Any]]]:
    """Compare batch pipelines strictly within each pricing basis (2.6 list vs 2.6 Flash list, PAYG vs PAYG)."""
    if clips <= 0:
        raise ValueError("clips must be >= 1.")
    if not 0.0 < approval_rate <= 1.0:
        raise ValueError("approval_rate must be in (0, 1].")
    approved = max(1, math.ceil(clips * approval_rate))

    w1080, h1080 = DIMENSIONS_BY_RESOLUTION["1080p"][ratio]
    tokens_1080 = calculate_video_tokens(w1080, h1080, output_duration)
    w720, h720 = DIMENSIONS_BY_RESOLUTION["720p"][ratio]
    tokens_720 = calculate_video_tokens(w720, h720, output_duration)

    # A. Seedance 2.6 vs 2.6 Flash published catalog list comparisons
    list_26f_720 = (tokens_720 / 1_000_000.0) * SEEDANCE_2_6_TOKEN_RATES_USD_PER_M["seedance-2.6-flash"]["no_video"]["720p"]
    list_26f_1080 = (tokens_1080 / 1_000_000.0) * SEEDANCE_2_6_TOKEN_RATES_USD_PER_M["seedance-2.6-flash"]["no_video"]["1080p"]
    list_26_720 = (tokens_720 / 1_000_000.0) * SEEDANCE_2_6_TOKEN_RATES_USD_PER_M["seedance-2.6"]["no_video"]["720p"]
    list_26_1080 = (tokens_1080 / 1_000_000.0) * SEEDANCE_2_6_TOKEN_RATES_USD_PER_M["seedance-2.6"]["no_video"]["1080p"]

    # B. Live HotAPI PAYG comparisons
    payg_25_480 = LIVE_HOTAPI_USD_PER_SEC["seedance-2.5-spicy"]["480p"] * output_duration
    payg_25_1080 = LIVE_HOTAPI_USD_PER_SEC["seedance-2.5-spicy"]["1080p"] * output_duration
    payg_enh_1080 = LIVE_HOTAPI_USD_PER_SEC["video-enhancer-spicy"]["1080p"] * output_duration
    payg_20_mini_480 = LIVE_HOTAPI_USD_PER_SEC["seedance-2.0-mini-spicy"]["480p"] * output_duration

    return {
        "catalog_list_pipelines": [
            {
                "pipeline": "2.6 Flash list 720p sweep + 2.6 Flash list 1080p finals",
                "status": "pending_api",
                "draft_clips": clips,
                "final_clips": approved,
                "total_usd": round(clips * list_26f_720 + approved * list_26f_1080 + 1e-9, 2),
            },
            {
                "pipeline": "2.6 Flash list native 1080p all clips",
                "status": "pending_api",
                "draft_clips": 0,
                "final_clips": clips,
                "total_usd": round(clips * list_26f_1080 + 1e-9, 2),
            },
            {
                "pipeline": "2.6 flagship list 720p sweep + 2.6 1080p finals",
                "status": "pending_api",
                "draft_clips": clips,
                "final_clips": approved,
                "total_usd": round(clips * list_26_720 + approved * list_26_1080 + 1e-9, 2),
            },
            {
                "pipeline": "2.6 flagship list native 1080p all clips",
                "status": "pending_api",
                "draft_clips": 0,
                "final_clips": clips,
                "total_usd": round(clips * list_26_1080 + 1e-9, 2),
            },
        ],
        "hotapi_payg_pipelines": [
            {
                "pipeline": "2.5 480p draft + Video Enhancer 1080p",
                "status": "live_hotapi",
                "draft_clips": clips,
                "final_clips": approved,
                "total_usd": round(clips * payg_25_480 + approved * payg_enh_1080 + 1e-9, 2),
            },
            {
                "pipeline": "2.0 Mini 480p sweep + 2.5 1080p finals",
                "status": "live_hotapi",
                "draft_clips": clips,
                "final_clips": approved,
                "total_usd": round(clips * payg_20_mini_480 + approved * payg_25_1080 + 1e-9, 2),
            },
            {
                "pipeline": "2.5 480p draft + 2.5 draft-to-video 1080p",
                "status": "live_hotapi",
                "draft_clips": clips,
                "final_clips": approved,
                "total_usd": round(clips * payg_25_480 + approved * payg_25_1080 + 1e-9, 2),
            },
            {
                "pipeline": "2.5 native 1080p all clips",
                "status": "live_hotapi",
                "draft_clips": 0,
                "final_clips": clips,
                "total_usd": round(clips * payg_25_1080 + 1e-9, 2),
            },
        ],
    }


def format_section(title: str, estimates: list[ModelEstimate]) -> str:
    lines = [
        title,
        "-" * 102,
        f"{'Model':<26} {'Status':<14} {'Res':<6} {'Tokens/clip':>12} {'$/clip':>10} {'$/out-s':>10} {'Batch $':>11}",
        "-" * 102,
    ]
    for item in estimates:
        if not item.supported:
            lines.append(
                f"{item.model:<26} {item.status:<14} {item.resolution:<6} {'N/A':>12} {'N/A':>10} {'N/A':>10} {'N/A':>11}  ({item.notes})"
            )
            continue
        tok_str = f"{int(round(item.tokens_per_clip)):,}" if item.tokens_per_clip is not None else "per-sec"
        clip_str = f"${item.usd_per_clip:.3f}" if item.usd_per_clip is not None else "N/A"
        sec_str = f"${item.usd_per_output_second:.4f}" if item.usd_per_output_second is not None else "N/A"
        batch_str = f"${item.batch_usd:.2f}" if item.batch_usd is not None else "N/A"
        lines.append(
            f"{item.model:<26} {item.status:<14} {item.resolution:<6} {tok_str:>12} {clip_str:>10} {sec_str:>10} {batch_str:>11}"
        )
    return "\n".join(lines)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="estimator.py",
        description="Seedance 2.5 vs 2.6 / 2.6 Flash token math and HotAPI budget estimator.",
    )
    parser.add_argument("--resolution", default="720p", choices=["480p", "720p", "1080p", "4k"])
    parser.add_argument("--duration", type=float, default=5.0, help="Output clip duration in seconds (default: 5)")
    parser.add_argument("--input-duration", type=float, default=0.0, help="Input video duration in seconds (default: 0)")
    parser.add_argument("--ratio", default="16:9", choices=["16:9", "4:3", "1:1", "3:4", "9:16", "21:9"])
    parser.add_argument("--width", type=int, default=None, help="Optional custom output width (requires --height)")
    parser.add_argument("--height", type=int, default=None, help="Optional custom output height (requires --width)")
    parser.add_argument("--clips", type=int, default=1, help="Number of clips in the batch (default: 1)")
    parser.add_argument("--approval-rate", type=float, default=0.25, help="Approval rate for batch pipeline comparison (default: 0.25)")
    parser.add_argument("--pipelines", action="store_true", help="Include 2.6 list-vs-list and live PAYG batch pipeline comparisons")
    parser.add_argument("--json", action="store_true", help="Emit JSON output")
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        list_estimates = estimate_catalog_list(
            resolution=args.resolution,
            output_duration=args.duration,
            input_duration=args.input_duration,
            ratio=args.ratio,
            clips=args.clips,
            width=args.width,
            height=args.height,
        )
        payg_estimates = estimate_hotapi_payg(
            resolution=args.resolution,
            output_duration=args.duration,
            input_duration=args.input_duration,
            ratio=args.ratio,
            clips=args.clips,
            width=args.width,
            height=args.height,
        )
        pipelines = (
            estimate_batch_pipelines(
                clips=args.clips,
                output_duration=args.duration,
                approval_rate=args.approval_rate,
                ratio=args.ratio,
            )
            if args.pipelines
            else None
        )
    except ValueError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2

    if args.json:
        payload: dict[str, Any] = {
            "inputs": {
                "resolution": args.resolution,
                "output_duration": args.duration,
                "input_duration": args.input_duration,
                "ratio": args.ratio,
                "clips": args.clips,
            },
            "catalog_list_estimates": [asdict(item) for item in list_estimates],
            "hotapi_payg_estimates": [asdict(item) for item in payg_estimates],
        }
        if pipelines is not None:
            payload["pipelines"] = pipelines
        print(json.dumps(payload, indent=2))
        return 0

    print(
        f"Seedance Token & Budget Estimator | ratio={args.ratio} clips={args.clips} "
        f"output={args.duration:g}s input={args.input_duration:g}s"
    )
    print()
    print(format_section("A. Seedance 2.6 vs 2.6 Flash Published Catalog List Estimates (+5.3%-6.4% vs 2.5 list)", list_estimates))
    print()
    print(format_section("B. Live HotAPI PAYG Budget Estimate (1000 credits = $1)", payg_estimates))
    if pipelines is not None:
        print("\nBatch Pipelines — A. Seedance 2.6 vs 2.6 Flash Published List:")
        print("-" * 102)
        for row in pipelines["catalog_list_pipelines"]:
            print(f"{row['pipeline']:<56} {row['status']:<15} total=${row['total_usd']:.2f}")
        print("\nBatch Pipelines — B. Live HotAPI PAYG Workflows Today:")
        print("-" * 102)
        for row in pipelines["hotapi_payg_pipelines"]:
            print(f"{row['pipeline']:<56} {row['status']:<15} total=${row['total_usd']:.2f}")
    print(
        "\nNote: Published 2.6 formula uses (W * H * 24 * total_duration) / 1024; "
        "actual metered frames include +1 frame (floor(((total_duration * 24) + 1) * W * H / 1024), ~0.8% higher at 5s)."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
