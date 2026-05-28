"""Auth endpoint tests."""


def test_register(client):
    r = client.post("/auth/register", json={"username": "alice", "email": "alice@test.com", "password": "pass123"})
    assert r.status_code == 201
    assert r.json()["username"] == "alice"
    assert "hashed_password" not in r.json()


def test_register_duplicate_email(client):
    client.post("/auth/register", json={"username": "alice", "email": "alice@test.com", "password": "pass123"})
    r = client.post("/auth/register", json={"username": "alice2", "email": "alice@test.com", "password": "pass123"})
    assert r.status_code == 400


def test_login(client):
    client.post("/auth/register", json={"username": "alice", "email": "alice@test.com", "password": "pass123"})
    r = client.post("/auth/login", data={"username": "alice", "password": "pass123"})
    assert r.status_code == 200
    assert "access_token" in r.json()


def test_login_wrong_password(client):
    client.post("/auth/register", json={"username": "alice", "email": "alice@test.com", "password": "pass123"})
    r = client.post("/auth/login", data={"username": "alice", "password": "wrong"})
    assert r.status_code == 401


def test_me(auth_client):
    client, headers = auth_client
    r = client.get("/auth/me", headers=headers)
    assert r.status_code == 200
    assert r.json()["username"] == "testuser"


def test_refresh(auth_client):
    client, headers = auth_client
    # Get refresh token
    r = client.post("/auth/login", data={"username": "testuser", "password": "secret123"})
    rt = r.json()["refresh_token"]
    r2 = client.post("/auth/refresh", json={"refresh_token": rt})
    assert r2.status_code == 200
    assert "access_token" in r2.json()
