import pytest


@pytest.fixture(autouse=True)
def _clean_security_env(monkeypatch):
    """Tests must not depend on the developer's real ai-service/.env.

    By default every test runs in development mode with no shared key.
    test_security.py sets its own values.
    """
    monkeypatch.delenv("AI_INTERNAL_KEY", raising=False)
    monkeypatch.delenv("APP_ENV", raising=False)
