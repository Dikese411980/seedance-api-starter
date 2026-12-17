"""Seedance 2.5 text-to-video starter using the official HotAPI Python SDK.

Targets live `seedance-2.5-spicy/text-to-video` today.
Note: Seedance 2.6 / 2.6 Flash were announced Dec 16, 2026 and API rollout is
pending. Once 2.6 endpoints go live on HotAPI, swap `MODEL` (and use `720p`,
`1080p`, or `4k`, since 2.6 drops `480p`).
"""

from __future__ import annotations

import os
import sys
import uuid
from pathlib import Path

import httpx
from hotapi import HotAPI, HotAPIError, TaskFailedError, TaskTimeoutError

# Live today on HotAPI. Swap this constant once Seedance 2.6 endpoints open.
MODEL = "seedance-2.5-spicy/text-to-video"

INPUT = {
    "prompt": "Slow tracking shot across a sunlit coastal boardwalk at dusk, ocean mist catching warm streetlights",
    "duration_seconds": 5,  # 4-30
    "resolution": "720p",   # 2.5 supports 480p, 720p, 1080p, 4k (2.6 starts at 720p)
    "ratio": "16:9",
    "generate_audio": True,
    "output_format": "mp4",
}


def main() -> None:
    job_id = os.environ.get("JOB_ID") or f"seedance-t2v-{uuid.uuid4()}"
    webhook_url = os.environ.get("HOTAPI_WEBHOOK_URL") or None
    print(f"JOB_ID={job_id}")

    with HotAPI() as client:  # reads HOTAPI_API_KEY
        try:
            task = client.generate(
                MODEL,
                INPUT,
                idempotency_key=job_id,
                webhook_url=webhook_url,
            )
            print(f"Task {task.id} {task.status}, estimated credits: {task.estimated_credits_cost}")
            task = client.tasks.wait(task.id, timeout=1800, poll_interval=5)
        except TaskTimeoutError as err:
            sys.exit(f"Task {err.task_id} still running. Rerun with JOB_ID={job_id}")
        except TaskFailedError as err:
            sys.exit(f"Task {err.task.id} {err.task_status}: {err.message}")
        except HotAPIError as err:
            sys.exit(f"{type(err).__name__}: {err.message} (request_id={err.request_id})")

    if not task.url:
        sys.exit(f"Task {task.id} returned no video URL")

    output = Path("seedance_2_5_t2v.mp4")
    with httpx.stream("GET", task.url, follow_redirects=True, timeout=120) as response:
        response.raise_for_status()
        with output.open("wb") as file:
            for chunk in response.iter_bytes():
                file.write(chunk)
    print(f"Saved {output}")


if __name__ == "__main__":
    main()
