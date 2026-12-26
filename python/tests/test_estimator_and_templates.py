"""Unit tests for the Seedance Token & Budget Estimator and starter templates."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest

PYTHON_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = PYTHON_DIR.parent
sys.path.insert(0, str(PYTHON_DIR))

import estimator  # noqa: E402


def by_model(items: list[estimator.ModelEstimate]) -> dict[str, estimator.ModelEstimate]:
    return {item.model: item for item in items}


def test_published_no_video_table_5s_16_9() -> None:
    res_720 = by_model(estimator.estimate_catalog_list(resolution="720p", output_duration=5))
    assert set(res_720) == {"seedance-2.6", "seedance-2.6-flash"}
    assert res_720["seedance-2.6"].tokens_per_clip == pytest.approx(108_000)
    assert res_720["seedance-2.6"].metered_tokens_plus_one_frame == 108_900
    assert round(res_720["seedance-2.6"].usd_per_clip or 0, 3) == 1.220
    assert res_720["seedance-2.6-flash"].tokens_per_clip == pytest.approx(108_000)
    assert round(res_720["seedance-2.6-flash"].usd_per_clip or 0, 3) == 0.799

    res_1080 = by_model(estimator.estimate_catalog_list(resolution="1080p", output_duration=5))
    assert res_1080["seedance-2.6"].tokens_per_clip == pytest.approx(243_000)
    assert round(res_1080["seedance-2.6"].usd_per_clip or 0, 3) == 3.013
    assert res_1080["seedance-2.6-flash"].tokens_per_clip == pytest.approx(243_000)
    assert round(res_1080["seedance-2.6-flash"].usd_per_clip or 0, 3) == 1.993

    res_4k = by_model(estimator.estimate_catalog_list(resolution="4k", output_duration=5))
    assert res_4k["seedance-2.6"].tokens_per_clip == pytest.approx(972_000)
    assert round(res_4k["seedance-2.6"].usd_per_clip or 0, 3) == 4.860
    assert not res_4k["seedance-2.6-flash"].supported


def test_published_with_video_table_10s_plus_10s_16_9() -> None:
    res_720 = by_model(
        estimator.estimate_catalog_list(resolution="720p", output_duration=10, input_duration=10)
    )
    assert res_720["seedance-2.6"].tokens_per_clip == pytest.approx(432_000)
    assert round(res_720["seedance-2.6"].usd_per_clip or 0, 2) == 2.94
    assert round(res_720["seedance-2.6-flash"].usd_per_clip or 0, 2) == 1.94

    res_1080 = by_model(
        estimator.estimate_catalog_list(resolution="1080p", output_duration=10, input_duration=10)
    )
    assert res_1080["seedance-2.6"].tokens_per_clip == pytest.approx(972_000)
    assert round(res_1080["seedance-2.6"].usd_per_clip or 0, 2) == 7.19
    assert round(res_1080["seedance-2.6-flash"].usd_per_clip or 0, 2) == 4.86

    res_4k = by_model(
        estimator.estimate_catalog_list(resolution="4k", output_duration=10, input_duration=10)
    )
    assert res_4k["seedance-2.6"].tokens_per_clip == pytest.approx(3_888_000)
    assert round(res_4k["seedance-2.6"].usd_per_clip or 0, 2) == 12.05


def test_official_dimensions_across_all_aspect_ratios() -> None:
    assert estimator.resolve_dimensions("720p", "4:3") == (1112, 834)
    assert estimator.resolve_dimensions("720p", "3:4") == (834, 1112)
    assert estimator.resolve_dimensions("720p", "1:1") == (960, 960)
    assert estimator.resolve_dimensions("720p", "9:16") == (720, 1280)
    assert estimator.resolve_dimensions("720p", "21:9") == (1470, 630)

    r_720_21_9 = by_model(estimator.estimate_catalog_list(resolution="720p", ratio="21:9", output_duration=5))
    assert r_720_21_9["seedance-2.6"].tokens_per_clip == pytest.approx(108_527.34375)

    assert estimator.resolve_dimensions("1080p", "4:3") == (1664, 1248)
    assert estimator.resolve_dimensions("1080p", "3:4") == (1248, 1664)
    assert estimator.resolve_dimensions("1080p", "1:1") == (1440, 1440)
    assert estimator.resolve_dimensions("1080p", "9:16") == (1080, 1920)
    assert estimator.resolve_dimensions("1080p", "21:9") == (2206, 946)

    assert estimator.resolve_dimensions("480p", "4:3") == (752, 560)
    assert estimator.resolve_dimensions("480p", "21:9") == (992, 432)
    assert estimator.resolve_dimensions("4k", "4:3") == (3328, 2496)
    assert estimator.resolve_dimensions("4k", "21:9") == (4412, 1892)


def test_480p_dropped_on_2_6_and_live_2_5_payg_rates_with_input_video() -> None:
    cat_480 = by_model(estimator.estimate_catalog_list(resolution="480p", output_duration=5))
    assert not cat_480["seedance-2.6"].supported
    assert not cat_480["seedance-2.6-flash"].supported

    payg_480 = by_model(estimator.estimate_hotapi_payg(resolution="480p", output_duration=5))
    assert not payg_480["seedance-2.6-spicy"].supported
    assert payg_480["seedance-2.6-flash-spicy"].usd_per_clip == pytest.approx(0.400)
    assert payg_480["seedance-2.5-spicy"].usd_per_clip == pytest.approx(1.028)
    assert payg_480["seedance-2.5-flash-spicy"].usd_per_clip == pytest.approx(0.680)
    assert payg_480["seedance-2.0-spicy"].usd_per_clip == pytest.approx(0.700)
    assert payg_480["seedance-2.0-fast-spicy"].usd_per_clip == pytest.approx(0.265)
    assert payg_480["seedance-2.0-mini-spicy"].usd_per_clip == pytest.approx(0.150)

    payg_edit = by_model(
        estimator.estimate_hotapi_payg(resolution="720p", output_duration=10, input_duration=10)
    )
    assert payg_edit["seedance-2.6-spicy"].usd_per_clip == pytest.approx(20 * 0.51)
    assert payg_edit["seedance-2.6-flash-spicy"].usd_per_clip == pytest.approx(20 * 0.164)
    assert payg_edit["seedance-2.5-spicy"].usd_per_clip == pytest.approx(20 * 0.4624)
    assert payg_edit["seedance-2.5-flash-spicy"].usd_per_clip == pytest.approx(20 * 0.304)


def test_separated_100_clip_batch_pipelines() -> None:
    batches = estimator.estimate_batch_pipelines(clips=100, output_duration=5, approval_rate=0.25)
    list_rows = {r["pipeline"]: r for r in batches["catalog_list_pipelines"]}
    payg_rows = {r["pipeline"]: r for r in batches["hotapi_payg_pipelines"]}

    # List vs list (2.6 vs 2.6 Flash only; no 2.5 list dollar baselines)
    assert list_rows["2.6 Flash list 720p sweep + 2.6 Flash list 1080p finals"]["total_usd"] == pytest.approx(129.74)
    assert list_rows["2.6 Flash list native 1080p all clips"]["total_usd"] == pytest.approx(199.26)
    assert list_rows["2.6 flagship list 720p sweep + 2.6 1080p finals"]["total_usd"] == pytest.approx(197.37)
    assert list_rows["2.6 flagship list native 1080p all clips"]["total_usd"] == pytest.approx(301.32)

    # Live HotAPI PAYG vs PAYG
    assert payg_rows["2.5 480p draft + Video Enhancer 1080p"]["total_usd"] == pytest.approx(111.55)
    assert payg_rows["2.0 Mini 480p sweep + 2.5 1080p finals"]["total_usd"] == pytest.approx(157.15)
    assert payg_rows["2.5 480p draft + 2.5 draft-to-video 1080p"]["total_usd"] == pytest.approx(244.95)
    assert payg_rows["2.5 native 1080p all clips"]["total_usd"] == pytest.approx(568.60)


def test_cli_json_and_validation(capsys: pytest.CaptureFixture[str]) -> None:
    rc = estimator.main(["--resolution", "720p", "--duration", "5", "--clips", "10", "--pipelines", "--json"])
    assert rc == 0
    data = json.loads(capsys.readouterr().out)
    assert data["inputs"]["clips"] == 10
    assert len(data["catalog_list_estimates"]) == 2
    assert len(data["hotapi_payg_estimates"]) == 7
    assert "catalog_list_pipelines" in data["pipelines"]
    assert "hotapi_payg_pipelines" in data["pipelines"]

    rc_err = estimator.main(["--width", "1280"])
    assert rc_err == 2


def test_templates_and_out_of_box_n8n_workflow() -> None:
    py_26_t2v = (PYTHON_DIR / "seedance_2_6_text_to_video.py").read_text(encoding="utf-8")
    assert 'MODEL = "seedance-2.6-spicy/text-to-video"' in py_26_t2v

    py_26_flash = (PYTHON_DIR / "seedance_2_6_flash_image_to_video.py").read_text(encoding="utf-8")
    assert 'MODEL = "seedance-2.6-flash-spicy/image-to-video"' in py_26_flash

    py_t2v = (PYTHON_DIR / "seedance_2_5_text_to_video.py").read_text(encoding="utf-8")
    assert 'MODEL = "seedance-2.5-spicy/text-to-video"' in py_t2v

    py_flash = (PYTHON_DIR / "seedance_2_5_flash_image_to_video.py").read_text(encoding="utf-8")
    assert 'MODEL = "seedance-2.5-flash-spicy/image-to-video"' in py_flash

    raw_wf = (REPO_ROOT / "n8n" / "seedance-2-5-async-webhook-workflow.json").read_text(encoding="utf-8")
    workflow = json.loads(raw_wf)
    node_types = {n["type"] for n in workflow["nodes"]}
    assert "n8n-nodes-base.stopAndError" in node_types
    assert "require(" not in raw_wf
    assert "$env" not in raw_wf
    assert "?webhook=" not in raw_wf
