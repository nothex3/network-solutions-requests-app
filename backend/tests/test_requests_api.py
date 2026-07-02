from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.database import Base, get_db
from app.main import app


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    TestingSessionLocal = sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
        future=True,
    )
    Base.metadata.create_all(bind=engine)

    def override_get_db() -> Generator[Session, None, None]:
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def create_request(
    client: TestClient,
    *,
    title: str,
    description: str | None = None,
    priority: str = "normal",
    status: str = "new",
) -> dict:
    response = client.post(
        "/api/requests",
        json={
            "title": title,
            "description": description,
            "priority": priority,
            "status": status,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_health_check(client: TestClient) -> None:
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_create_and_read_request_item(client: TestClient) -> None:
    created = create_request(
        client,
        title="Настроить VPN",
        description="Нужен доступ для нового сотрудника",
        priority="high",
    )

    assert created["id"] == 1
    assert created["title"] == "Настроить VPN"
    assert created["description"] == "Нужен доступ для нового сотрудника"
    assert created["status"] == "new"
    assert created["priority"] == "high"
    assert created["created_at"].endswith("Z")
    assert created["updated_at"].endswith("Z")

    response = client.get(f"/api/requests/{created['id']}")

    assert response.status_code == 200
    assert response.json()["id"] == created["id"]


def test_list_filters_search_sorting_and_pagination(client: TestClient) -> None:
    create_request(client, title="VPN доступ", description="Для отдела продаж", priority="high")
    create_request(client, title="Замена мыши", description="Не работает кнопка", priority="low")
    create_request(client, title="Настроить почту", description="VPN не нужен", priority="normal", status="in_progress")

    filtered_response = client.get("/api/requests?status=new&priority=high&search=vpn")

    assert filtered_response.status_code == 200
    filtered = filtered_response.json()
    assert filtered["total"] == 1
    assert filtered["items"][0]["title"] == "VPN доступ"

    sorted_response = client.get("/api/requests?sort_by=priority&sort_order=desc&limit=2&offset=0")

    assert sorted_response.status_code == 200
    sorted_page = sorted_response.json()
    assert sorted_page["total"] == 3
    assert sorted_page["limit"] == 2
    assert sorted_page["offset"] == 0
    assert sorted_page["has_next"] is True
    assert [item["priority"] for item in sorted_page["items"]] == ["high", "normal"]


def test_done_request_business_rules(client: TestClient) -> None:
    request_item = create_request(client, title="Закрываемая заявка")

    done_response = client.patch(
        f"/api/requests/{request_item['id']}/status",
        json={"status": "done"},
    )
    assert done_response.status_code == 200
    assert done_response.json()["status"] == "done"

    edit_response = client.patch(
        f"/api/requests/{request_item['id']}",
        json={"title": "Новый заголовок"},
    )
    assert edit_response.status_code == 409
    assert edit_response.json()["detail"] == "Request item with status 'done' cannot be edited"

    rollback_response = client.patch(
        f"/api/requests/{request_item['id']}/status",
        json={"status": "new"},
    )
    assert rollback_response.status_code == 409
    assert rollback_response.json()["detail"] == "Request item with status 'done' cannot be moved back to another status"


def test_admin_login_and_protected_delete(client: TestClient) -> None:
    request_item = create_request(client, title="Удаляемая заявка")

    delete_without_token = client.delete(f"/api/requests/{request_item['id']}")
    assert delete_without_token.status_code == 401

    login_response = client.post(
        "/api/auth/login",
        json={"username": "admin", "password": "admin"},
    )
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]

    delete_response = client.delete(
        f"/api/requests/{request_item['id']}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert delete_response.status_code == 204

    read_deleted_response = client.get(f"/api/requests/{request_item['id']}")
    assert read_deleted_response.status_code == 404


def test_done_request_cannot_be_deleted_even_by_admin(client: TestClient) -> None:
    request_item = create_request(client, title="Неудаляемая заявка", status="done")
    token = client.post(
        "/api/auth/login",
        json={"username": "admin", "password": "admin"},
    ).json()["access_token"]

    delete_response = client.delete(
        f"/api/requests/{request_item['id']}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert delete_response.status_code == 409
    assert delete_response.json()["detail"] == "Request item with status 'done' cannot be deleted"
