from fastapi.testclient import TestClient

from app.main import app
from app.schemas.analysis import JobAnalysisRequest
from app.services.job_analyzer import analyze_job

client = TestClient(app)


def run(description, **kwargs):
    return analyze_job(JobAnalysisRequest(description=description, **kwargs))


def ids(result):
    return [f.rule_id for f in result.findings]


def test_fee_request_is_flagged():
    result = run("Congratulations, you are selected. Pay a registration fee of Rs 999 to confirm.")
    assert "upfront_fee" in ids(result)


def test_explicit_payment_amount_and_fee_is_high_concern():
    result = run("You are selected! Pay Rs 999 now as a registration fee to confirm your seat today.")
    assert "job_payment_request" in ids(result)
    assert result.risk_label == "high_concern"


def test_free_email_is_flagged():
    result = run("We are hiring a junior analyst. Please send your resume to apply.",
                 company_name="TCS", recruiter_email="hr.tcs@gmail.com")
    assert "free_email_recruiter" in ids(result)
    assert result.risk_label == "caution"


def test_email_domain_mismatch():
    result = run("We are hiring a junior analyst. Please send your resume to apply.",
                 company_name="Infosys", recruiter_email="jobs@randomhire.com")
    assert "email_company_mismatch" in ids(result)


def test_matching_company_domain_not_flagged():
    result = run("We are hiring a Python developer. Apply on our careers page.",
                 company_name="Infosys Limited", recruiter_email="careers@infosys.com")
    assert "email_company_mismatch" not in ids(result)
    assert "free_email_recruiter" not in ids(result)
    assert result.risk_label == "no_significant_indicators"


def test_lookalike_brand_email_domain():
    result = run("We are hiring a support executive. Apply by email.",
                 company_name="Amazon", recruiter_email="hr@amazon-careers-india.xyz")
    assert "email_domain:brand_impersonation" in ids(result)


def test_telegram_interview():
    result = run("Our HR will conduct your interview on Telegram. Join the group to start.")
    assert "messaging_app_interview" in ids(result)


def test_high_salary_alone_is_not_flagged():
    result = run("Python developer needed, salary Rs 90000 per month. Apply on our official careers page.")
    assert result.risk_label == "no_significant_indicators"


def test_company_and_recruiter_are_never_marked_verified():
    result = run("We are hiring a Python developer. Apply on our careers page.")
    assert any(c.status == "not_checked" and "registration" in c.name.lower() for c in result.checks)
    assert any(c.status == "not_checked" and "recruiter identity" in c.name.lower() for c in result.checks)
    assert len(result.checklist) >= 5


def test_api_endpoint_works():
    r = client.post("/api/v1/analyze/job-offer", json={
        "description": "Earn money from home. Pay a registration fee to start today.",
        "company_name": "Acme",
    })
    assert r.status_code == 200
    body = r.json()
    assert body["analysis_type"] == "job"
    assert "checklist" in body and "checks" in body


def test_api_rejects_short_description():
    r = client.post("/api/v1/analyze/job-offer", json={"description": "hi"})
    assert r.status_code == 422
