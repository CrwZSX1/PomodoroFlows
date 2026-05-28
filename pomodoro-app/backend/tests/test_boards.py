"""Board and task endpoint tests."""


def test_create_board(auth_client):
    client, h = auth_client
    r = client.post("/boards", json={"name": "Meu Quadro"}, headers=h)
    assert r.status_code == 201
    data = r.json()
    assert data["name"] == "Meu Quadro"
    assert len(data["columns"]) == 3  # default columns


def test_list_boards(auth_client):
    client, h = auth_client
    client.post("/boards", json={"name": "B1"}, headers=h)
    client.post("/boards", json={"name": "B2"}, headers=h)
    r = client.get("/boards", headers=h)
    assert r.status_code == 200
    assert len(r.json()) == 2


def test_delete_board(auth_client):
    client, h = auth_client
    r = client.post("/boards", json={"name": "Del"}, headers=h)
    bid = r.json()["id"]
    r2 = client.delete(f"/boards/{bid}", headers=h)
    assert r2.status_code == 204


def test_create_task(auth_client):
    client, h = auth_client
    board = client.post("/boards", json={"name": "B"}, headers=h).json()
    col_id = board["columns"][0]["id"]
    r = client.post(f"/tasks/column/{col_id}", json={"title": "Task 1", "priority": "high"}, headers=h)
    assert r.status_code == 201
    assert r.json()["title"] == "Task 1"


def test_move_task(auth_client):
    client, h = auth_client
    board = client.post("/boards", json={"name": "B"}, headers=h).json()
    col1 = board["columns"][0]["id"]
    col2 = board["columns"][1]["id"]
    task = client.post(f"/tasks/column/{col1}", json={"title": "T"}, headers=h).json()
    r = client.put(f"/tasks/{task['id']}/move", json={"column_id": col2, "position": 0}, headers=h)
    assert r.status_code == 200
    assert r.json()["column_id"] == col2


def test_delete_task(auth_client):
    client, h = auth_client
    board = client.post("/boards", json={"name": "B"}, headers=h).json()
    col_id = board["columns"][0]["id"]
    task = client.post(f"/tasks/column/{col_id}", json={"title": "T"}, headers=h).json()
    r = client.delete(f"/tasks/{task['id']}", headers=h)
    assert r.status_code == 204
