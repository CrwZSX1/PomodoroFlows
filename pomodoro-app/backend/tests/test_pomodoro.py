"""Pomodoro endpoint tests."""


def test_start_session(auth_client):
    client, h = auth_client
    r = client.post("/pomodoro/sessions", json={"session_type": "work", "duration_seconds": 1500}, headers=h)
    assert r.status_code == 201
    assert r.json()["completed"] is False


def test_complete_session(auth_client):
    client, h = auth_client
    s = client.post("/pomodoro/sessions", json={"session_type": "work"}, headers=h).json()
    r = client.put(f"/pomodoro/sessions/{s['id']}/complete", json={"completed": True}, headers=h)
    assert r.status_code == 200
    assert r.json()["completed"] is True
    assert r.json()["ended_at"] is not None


def test_dashboard(auth_client):
    client, h = auth_client
    s = client.post("/pomodoro/sessions", json={"session_type": "work"}, headers=h).json()
    client.put(f"/pomodoro/sessions/{s['id']}/complete", json={"completed": True}, headers=h)
    r = client.get("/pomodoro/dashboard", headers=h)
    assert r.status_code == 200
    d = r.json()
    assert d["total_sessions"] == 1
    assert d["completed_sessions"] == 1
    assert d["completion_rate"] == 100.0


def test_export_csv(auth_client):
    client, h = auth_client
    s = client.post("/pomodoro/sessions", json={"session_type": "work"}, headers=h).json()
    client.put(f"/pomodoro/sessions/{s['id']}/complete", json={"completed": True}, headers=h)
    r = client.get("/pomodoro/export/csv", headers=h)
    assert r.status_code == 200
    assert "text/csv" in r.headers["content-type"]
