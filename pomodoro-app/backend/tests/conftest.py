"""Test fixtures."""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.db.session import Base
from app.core.deps import get_db
from app.main import app

TEST_DATABASE_URL = "sqlite:///./test_pomodoro.db"
engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def auth_client(client):
    """Returns (client, headers) after registering and logging in a test user."""
    client.post("/auth/register", json={"username": "testuser", "email": "test@example.com", "password": "secret123"})
    resp = client.post("/auth/login", data={"username": "testuser", "password": "secret123"})
    token = resp.json()["access_token"]
    return client, {"Authorization": f"Bearer {token}"}
