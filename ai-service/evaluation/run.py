"""Evaluation of the rule engines on a SYNTHETIC, hand-labeled dataset.

Run from the ai-service folder:
    .venv\\Scripts\\python.exe -m evaluation.run           print results and rewrite docs/model-evaluation.md
    .venv\\Scripts\\python.exe -m evaluation.run --check   fail if docs/model-evaluation.md is out of date

Results on synthetic data are NOT real-world accuracy.
"""

from __future__ import annotations

import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

from app.schemas.analysis import JobAnalysisRequest
from app.services.job_analyzer import analyze_job
from app.services.text_analyzer import analyze_text

HERE = Path(__file__).resolve().parent
DATASET = HERE / "dataset.jsonl"
DOC = HERE.parents[1] / "docs" / "model-evaluation.md"
CHATBOT = HERE.parents[1] / "frontend" / "src" / "chatbot" / "knowledge.ts"

FLAGGED = {"caution", "high_concern", "flagged_unsafe"}
CATEGORY_ORDER = ["legitimate", "phishing", "payment_scam", "impersonation", "fake_job", "fp_trap", "ambiguous", "unsupported_language"]
SUPPORTED_LANGS = {"en"}
MARK_BEGIN = "<!-- metrics-json:begin"
MARK_END = "metrics-json:end -->"


def load() -> list[dict]:
    rows = []
    for n, line in enumerate(DATASET.read_text(encoding="utf-8").splitlines(), start=1):
        if line.strip():
            row = json.loads(line)
            assert row["expected"] in {"scam", "legitimate", "ambiguous"}, f"line {n}: bad expected"
            rows.append(row)
    ids = [r["id"] for r in rows]
    assert len(ids) == len(set(ids)), "duplicate ids in dataset"
    return rows


def predict(row: dict) -> str:
    if row["analyzer"] == "job":
        req = JobAnalysisRequest(
            description=row["text"],
            company_name=row.get("company_name"),
            job_title=row.get("job_title"),
            recruiter_email=row.get("recruiter_email"),
            job_url=row.get("job_url"),
        )
        return analyze_job(req).risk_label
    return analyze_text(row["text"]).risk_label


def ratio(a: int, b: int) -> float | None:
    return round(a / b, 3) if b else None


def confusion(rows: list[dict], flagged_labels: set[str]) -> dict:
    tp = sum(1 for r in rows if r["expected"] == "scam" and r["pred"] in flagged_labels)
    fn = sum(1 for r in rows if r["expected"] == "scam" and r["pred"] not in flagged_labels)
    fp = sum(1 for r in rows if r["expected"] == "legitimate" and r["pred"] in flagged_labels)
    tn = sum(1 for r in rows if r["expected"] == "legitimate" and r["pred"] not in flagged_labels)
    return {
        "tp": tp, "fn": fn, "fp": fp, "tn": tn,
        "precision": ratio(tp, tp + fp),
        "recall": ratio(tp, tp + fn),
        "false_positive_rate": ratio(fp, fp + tn),
    }


def evaluate() -> dict:
    rows = load()
    for r in rows:
        r["pred"] = predict(r)

    scored = [r for r in rows if r["lang"] in SUPPORTED_LANGS and r["expected"] != "ambiguous"]

    per_category = {}
    for cat in CATEGORY_ORDER:
        group = [r for r in rows if r["category"] == cat]
        if not group:
            continue
        expected = Counter(r["expected"] for r in group)
        entry = {
            "n": len(group),
            "expected": dict(sorted(expected.items())),
            "predicted": dict(sorted(Counter(r["pred"] for r in group).items())),
            "scored": cat not in {"ambiguous", "unsupported_language"},
        }
        if entry["scored"]:
            c = confusion(group, FLAGGED)
            if expected.get("scam"):
                entry["recall"] = c["recall"]
            if expected.get("legitimate"):
                entry["false_positive_rate"] = c["false_positive_rate"]
        per_category[cat] = entry

    per_subcategory = {}
    for r in rows:
        if r.get("subcategory"):
            per_subcategory.setdefault(r["subcategory"], []).append(r)
    subcats = {
        name: {"n": len(g), "flagged": sum(1 for r in g if r["pred"] in FLAGGED), "false_positive_rate": confusion(g, FLAGGED)["false_positive_rate"]}
        for name, g in sorted(per_subcategory.items())
    }

    per_analyzer = {}
    for analyzer in ("text", "job"):
        group = [r for r in scored if r["analyzer"] == analyzer]
        per_analyzer[analyzer] = {"n": len(group), **confusion(group, FLAGGED)}

    mistakes = [
        {"id": r["id"], "category": r["category"], "expected": r["expected"], "predicted": r["pred"]}
        for r in scored
        if (r["expected"] == "scam") != (r["pred"] in FLAGGED)
    ]

    unsupported = [
        {"id": r["id"], "lang": r["lang"], "expected": r["expected"], "predicted": r["pred"]}
        for r in rows
        if r["lang"] not in SUPPORTED_LANGS
    ]

    ambiguous = dict(sorted(Counter(r["pred"] for r in rows if r["expected"] == "ambiguous").items()))

    return {
        "dataset_size": len(rows),
        "scored_size": len(scored),
        "engine_versions": sorted({analyze_text("version probe text here").engine_version}),
        "positive_means": "risk label is caution, high_concern or flagged_unsafe",
        "overall_any_warning": confusion(scored, FLAGGED),
        "overall_high_concern_only": confusion(scored, {"high_concern", "flagged_unsafe"}),
        "per_analyzer": per_analyzer,
        "per_category": per_category,
        "fp_trap_subcategories": subcats,
        "ambiguous_predictions": ambiguous,
        "unsupported_language": unsupported,
        "mistakes": mistakes,
    }


def pct(v: float | None) -> str:
    return "n/a" if v is None else f"{v * 100:.1f}%"


def render(m: dict) -> str:
    o = m["overall_any_warning"]
    h = m["overall_high_concern_only"]
    lines = [
        "# Model evaluation",
        "",
        "> **Results on synthetic data are NOT real-world accuracy.**",
        "> The examples were written by the project team, who can also see the rules. That makes these numbers optimistic.",
        "> There is **no machine-learning model**: these are the fixed rule engines (text and JobGuard).",
        "",
        "This file is generated by `ai-service/evaluation/run.py`. Do not edit the numbers by hand.",
        "`node scripts/check-all.js` fails if this file is out of date.",
        "",
        "## Dataset",
        "",
        f"- {m['dataset_size']} hand-written **synthetic** messages in `ai-service/evaluation/dataset.jsonl`. None is a real message from a real person.",
        "- Links use made-up names. They are never opened. Any match with a real website is accidental.",
        f"- {m['scored_size']} English examples with a clear label are scored. Ambiguous and Hindi/Odia examples are reported but **not scored**.",
        f"- Engine version: {', '.join(m['engine_versions'])}.",
        f"- \"Flagged\" means: {m['positive_means']}. `no_significant_indicators` and `unable_to_determine` count as not flagged.",
        "",
        "## Overall (English, clear labels)",
        "",
        "| Threshold | Precision | Recall | False-positive rate | TP | FN | FP | TN |",
        "|---|---|---|---|---|---|---|---|",
        f"| Any warning (caution or higher) | {pct(o['precision'])} | {pct(o['recall'])} | {pct(o['false_positive_rate'])} | {o['tp']} | {o['fn']} | {o['fp']} | {o['tn']} |",
        f"| High concern only | {pct(h['precision'])} | {pct(h['recall'])} | {pct(h['false_positive_rate'])} | {h['tp']} | {h['fn']} | {h['fp']} | {h['tn']} |",
        "",
        "## Per analyzer (threshold: any warning)",
        "",
        "| Analyzer | Examples | Precision | Recall | False-positive rate |",
        "|---|---|---|---|---|",
    ]
    for name, a in m["per_analyzer"].items():
        lines.append(f"| {name} | {a['n']} | {pct(a['precision'])} | {pct(a['recall'])} | {pct(a['false_positive_rate'])} |")
    lines += [
        "",
        "## Per category (threshold: any warning)",
        "",
        "Each category holds only scam examples or only legitimate ones, so precision cannot be computed inside one category.",
        "Scam categories show **recall** (how many scams got a warning). Legitimate categories show the **false-positive rate** (how many honest messages got a warning).",
        "",
        "| Category | Examples | Recall | False-positive rate | Labels the engine gave |",
        "|---|---|---|---|---|",
    ]
    for cat, c in m["per_category"].items():
        rec = pct(c.get("recall")) if "recall" in c else "-"
        fpr = pct(c.get("false_positive_rate")) if "false_positive_rate" in c else "-"
        if not c["scored"]:
            rec = fpr = "not scored"
        preds = ", ".join(f"{k}: {v}" for k, v in c["predicted"].items())
        lines.append(f"| {cat} | {c['n']} | {rec} | {fpr} | {preds} |")
    lines += [
        "",
        "## False-positive traps",
        "",
        "Honest messages that look a bit like scams: real bank \"never share your OTP\" notices, honest recruiters using Gmail, high (but real) salaries, and grammar mistakes.",
        "",
        "| Trap | Examples | Got a warning | False-positive rate |",
        "|---|---|---|---|",
    ]
    for name, s in m["fp_trap_subcategories"].items():
        lines.append(f"| {name} | {s['n']} | {s['flagged']} | {pct(s['false_positive_rate'])} |")
    lines += [
        "",
        "## Ambiguous examples (not scored)",
        "",
        "These could be honest or a scam. There is no right answer, so they are not counted. Labels the engine gave: "
        + ", ".join(f"{k}: {v}" for k, v in m["ambiguous_predictions"].items()) + ".",
        "",
        "## Hindi and Odia: UNSUPPORTED",
        "",
        "The engine only has English rules. These examples show what happens today. **Do not claim Hindi or Odia support.**",
        "",
        "| ID | Language | Expected | Engine label |",
        "|---|---|---|---|",
    ]
    for u in m["unsupported_language"]:
        lines.append(f"| {u['id']} | {u['lang']} | {u['expected']} | {u['predicted']} |")
    lines += [
        "",
        "## Every mistake (scored examples)",
        "",
    ]
    if m["mistakes"]:
        lines += ["| ID | Category | Expected | Engine label |", "|---|---|---|---|"]
        for x in m["mistakes"]:
            lines.append(f"| {x['id']} | {x['category']} | {x['expected']} | {x['predicted']} |")
    else:
        lines.append("None on this dataset. That does not mean the engine makes no mistakes in real life.")
    lines += [
        "",
        "## What these numbers do not tell you",
        "",
        "- How the engine does on **real** messages. Real scams change wording all the time.",
        "- Anything about Hindi, Odia or other languages.",
        "- Anything about the QR and screenshot checkers (screenshots depend on OCR quality).",
        "- Calibrated probabilities. The engine gives labels, not probabilities.",
        "",
        MARK_BEGIN,
        json.dumps(m, indent=1, ensure_ascii=False),
        MARK_END,
        "",
    ]
    return "\n".join(lines)


def saved_metrics() -> dict | None:
    if not DOC.exists():
        return None
    text = DOC.read_text(encoding="utf-8")
    if MARK_BEGIN not in text:
        return None
    body = text.split(MARK_BEGIN, 1)[1].split(MARK_END, 1)[0]
    return json.loads(body)


def main() -> int:
    metrics = evaluate()
    o = metrics["overall_any_warning"]
    print(f"Synthetic evaluation ({metrics['scored_size']} scored of {metrics['dataset_size']}). NOT real-world accuracy.")
    print(f"  any warning: precision {pct(o['precision'])}, recall {pct(o['recall'])}, false-positive rate {pct(o['false_positive_rate'])}")
    for cat, c in metrics["per_category"].items():
        extra = []
        if "recall" in c:
            extra.append(f"recall {pct(c['recall'])}")
        if "false_positive_rate" in c:
            extra.append(f"FPR {pct(c['false_positive_rate'])}")
        print(f"  {cat:<22} n={c['n']:<3} {'  '.join(extra) or 'not scored'}")
    print(f"  mistakes: {len(metrics['mistakes'])}")

    # The chatbot quotes the headline numbers. They must match the evaluation.
    claims = [f"about **{round(o['recall'] * 100)}%** of the scams", f"about **{round(o['false_positive_rate'] * 100)}%** of the honest ones"]
    chatbot = CHATBOT.read_text(encoding="utf-8") if CHATBOT.exists() else ""
    missing = [c for c in claims if c not in chatbot]

    if "--check" in sys.argv:
        if saved_metrics() != json.loads(json.dumps(metrics)):
            print("docs/model-evaluation.md is OUT OF DATE. Run: python -m evaluation.run")
            return 1
        if missing:
            print(f"frontend/src/chatbot/knowledge.ts quotes old numbers. It must contain: {missing}")
            return 1
        print("docs/model-evaluation.md is up to date.")
        return 0

    DOC.parent.mkdir(parents=True, exist_ok=True)
    DOC.write_text(render(metrics), encoding="utf-8")
    print(f"Wrote {DOC}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
