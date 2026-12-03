"""The landing page must show REAL engine output. This test fails if the saved
example no longer matches what the engine returns today.
Fix: run  .venv\\Scripts\\python.exe -m tools.make_examples
"""

import json

from tools.make_examples import OUT, build


def test_saved_examples_match_the_engine():
    assert OUT.exists(), "Run: python -m tools.make_examples"
    saved = json.loads(OUT.read_text(encoding="utf-8"))
    assert saved == build(), "Example output is out of date. Run: python -m tools.make_examples"


def test_examples_are_synthetic_and_use_a_reserved_domain():
    for ex in build()["examples"]:
        for word in ("http://", "https://"):
            if word in ex["input"]:
                assert ".example/" in ex["input"], "Sample links must use the reserved .example domain"


def test_the_normal_notice_is_not_called_safe():
    notice = next(e for e in build()["examples"] if e["id"] == "bank_notice")
    assert notice["output"]["risk_label"] == "no_significant_indicators"
    assert "safe" not in notice["output"]["risk_label"]
    assert "does not prove" in notice["output"]["summary"]
