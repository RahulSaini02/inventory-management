"""
Tests for task and purchase order endpoints.
"""
import pytest

import main


@pytest.fixture(autouse=True)
def reset_state():
    """Keep tests independent of each other's in-memory writes."""
    main.tasks.clear()
    main.purchase_orders.clear()
    yield
    main.tasks.clear()
    main.purchase_orders.clear()


PO = {"backlog_item_id": "1", "supplier_name": "Acme", "quantity": 10,
      "unit_cost": 2.5, "expected_delivery_date": "2026-01-15"}


class TestTaskEndpoints:
    """Test suite for task endpoints."""

    def test_task_lifecycle(self, client):
        created = client.post("/api/tasks", json={"title": "Count stock", "priority": "high", "dueDate": "2026-01-15"})
        assert created.status_code == 201
        task_id = created.json()["id"]
        assert [t["id"] for t in client.get("/api/tasks").json()] == [task_id]
        assert client.patch(f"/api/tasks/{task_id}").json()["status"] == "completed"
        assert client.patch(f"/api/tasks/{task_id}").json()["status"] == "pending"
        assert client.delete(f"/api/tasks/{task_id}").status_code == 200
        assert client.get("/api/tasks").json() == []

    def test_invalid_and_missing_tasks(self, client):
        assert client.post("/api/tasks", json={"title": "", "dueDate": "2026-01-15"}).status_code == 422
        assert client.patch("/api/tasks/nope").status_code == 404
        assert client.delete("/api/tasks/nope").status_code == 404


class TestPurchaseOrderEndpoints:
    """Test suite for purchase order endpoints."""

    def test_create_and_fetch_purchase_order(self, client):
        created = client.post("/api/purchase-orders", json=PO)
        assert created.status_code == 201
        assert client.get("/api/purchase-orders/1").json() == created.json()
        flags = {b["id"]: b["has_purchase_order"] for b in client.get("/api/backlog").json()}
        assert flags["1"] is True and flags["2"] is False

    def test_purchase_order_errors(self, client):
        assert client.get("/api/purchase-orders/1").status_code == 404
        assert client.post("/api/purchase-orders", json={**PO, "backlog_item_id": "99"}).status_code == 404
        assert client.post("/api/purchase-orders", json={**PO, "quantity": 0}).status_code == 422
        assert client.post("/api/purchase-orders", json=PO).status_code == 201
        assert client.post("/api/purchase-orders", json=PO).status_code == 409
