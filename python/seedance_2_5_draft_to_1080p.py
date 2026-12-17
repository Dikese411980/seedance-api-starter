"""Seedance 2.5 480p draft -> 1080p finalize workflow on HotAPI.

Why this pattern matters: Seedance 2.6 drops 480p, so live `seedance-2.5-spicy`
remains the lowest-cost way to iterate on 480p drafts ($0.2056/s) and either
promote winners via `draft-to-video` or upscale via `video-enhancer-spicy` ($0.07/s 1080p).
"""

from __future__ import annotations

import os
import sys
import uuid
from pathlib import Path

import httpx
from hotapi import HotAPI, HotAPIError, TaskFailedError, TaskTimeoutError

DRAFT_MODEL = "seedance-2.5-spicy/text-to-video"
FINALIZE_MODEL = "seedance-2.5-spicy/draft-to-video"


def download_mp4(url: str, dest: Path) -> None:
    with httpx.stream("GET", url, follow_redirects=True, timeout=120) as response:
        response.raise_for_status()
        with dest.open("wb") as file:
            for chunk in response.iter_bytes():
                file.write(chunk)


def main() -> None:
    job_id = os.environ.get("JOB_ID") or f"seedance-draft-{uuid.uuid4()}"
    print(f"JOB_ID={job_id}")

    with HotAPI() as client:  # reads HOTAPI_API_KEY
        try:
            draft_task = client.generate(
                DRAFT_MODEL,
                {
                    "prompt": "A vintage courier bike weaves through neon rain puddles, low tracking shot",
                    "duration_seconds": 5,
                    "resolution": "480p",
                    "ratio": "16:9",
                    "draft": True,
                    "generate_audio": True,
                },
                idempotency_key=f"{job_id}-draft",
            )
            print(f"Draft task {draft_task.id} queued, estimated credits: {draft_task.estimated_credits_cost}")
            draft_task = client.tasks.wait(draft_task.id, timeout=1800, poll_interval=5)
            if not draft_task.url:
                sys.exit(f"Draft {draft_task.id} returned no URL")
            download_mp4(draft_task.url, Path("draft_480p.mp4"))
            print("Saved draft_480p.mp4")

            # Promote the approved draft to 1080p (single finalize per draft_task_id).
            final_task = client.generate(
                FINALIZE_MODEL,
                {
                    "draft_task_id": draft_task.id,
                    "resolution": "1080p",
                    "output_format": "mp4",
                },
                idempotency_key=f"{job_id}-final",
            )
            print(f"Finalize task {final_task.id} queued, estimated credits: {final_task.estimated_credits_cost}")
            final_task = client.tasks.wait(final_task.id, timeout=1800, poll_interval=5)
        except TaskTimeoutError as err:
            sys.exit(f"Task {err.task_id} still running. Rerun with JOB_ID={job_id}")
        except TaskFailedError as err:
            sys.exit(f"Task {err.task.id} {err.task_status}: {err.message}")
        except HotAPIError as err:
            sys.exit(f"{type(err).__name__}: {err.message} (request_id={err.request_id})")

    if not final_task.url:
        sys.exit(f"Finalize task {final_task.id} returned no URL")

    download_mp4(final_task.url, Path("final_1080p.mp4"))
    print("Saved final_1080p.mp4")


if __name__ == "__main__":
    main()
