from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    assert client.get("/health").status_code == 200

def test_unknown_area_is_not_broadened():
    result = client.get("/api/v1/benchmarks", params={
        "area": "unknown neighbourhood", "bedrooms": 2, "property_type": "house"
    })
    assert result.json()["status"] == "unsupported_area"

def test_currency_is_required_to_be_valid():
    result = client.get("/api/v1/benchmarks", params={
        "area": "Bole", "bedrooms": 3, "property_type": "house", "currency": "EUR"
    })
    assert result.status_code == 422

def test_missing_history_is_not_invented():
    result = client.get("/api/v1/trends", params={
        "area": "Bole", "bedrooms": 3, "property_type": "house", "currency": "USD",
        "start": "2000-01-01", "split": "2001-01-01", "end": "2002-01-01"
    })
    assert result.json()["status"] == "not_enough_data"
