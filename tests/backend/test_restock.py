"""
Tests for restocking API endpoints.
"""
from datetime import datetime, timedelta

import pytest

import main

URL = "/api/restock/recommendations"


@pytest.fixture(autouse=True)
def reset_state():
    """Keep tests independent of each other's in-memory writes."""
    main.restock_orders.clear()
    yield
    main.restock_orders.clear()


class TestRestockRecommendations:
    """Test suite for restock recommendations."""

    @pytest.mark.parametrize("budget", [0, 500, 25000, 75789.88, 1_000_000])
    def test_never_exceeds_budget(self, client, budget):
        data = client.get(URL, params={"budget": budget}).json()
        assert data["total_cost"] <= budget
        assert data["total_cost"] + data["remaining_budget"] == pytest.approx(budget)
        assert sum(line["line_cost"] for line in data["lines"]) == pytest.approx(data["total_cost"])

    def test_shortfall_and_urgency_order(self, client):
        lines = client.get(URL, params={"budget": 0}).json()["lines"]
        for line in lines:
            expected = line["forecasted_demand"] + line["reorder_point"] - line["quantity_on_hand"]
            assert line["shortfall"] == expected > 0
        assert [line["sku"] for line in lines] == [
            "TMP-201", "SRV-301", "MCU-401", "PCB-001", "STP-303", "PSU-501"
        ]

    def test_full_budget_covers_every_shortfall(self, client):
        full = client.get(URL, params={"budget": 0}).json()["full_coverage_cost"]
        data = client.get(URL, params={"budget": full}).json()
        assert all(line["quantity"] == line["shortfall"] for line in data["lines"])
        assert data["remaining_budget"] == 0

    def test_partial_fill_skips_unaffordable_items(self, client):
        # One TMP-201 costs 89.50; the rest buys cheaper items but no 445.00 servo
        lines = {line["sku"]: line for line in client.get(URL, params={"budget": 100}).json()["lines"]}
        assert lines["TMP-201"]["quantity"] == 1
        assert lines["SRV-301"]["quantity"] == 0
        assert lines["MCU-401"]["quantity"] == 1

    def test_filters(self, client):
        lines = client.get(URL, params={"budget": 1000, "warehouse": "London"}).json()["lines"]
        assert lines and all(line["warehouse"] == "London" for line in lines)
        lines = client.get(URL, params={"budget": 1000, "category": "sensors"}).json()["lines"]
        assert [line["sku"] for line in lines] == ["TMP-201"]

    @pytest.mark.parametrize("budget", ["-1", "inf", "nan", "abc", "1e308"])
    def test_invalid_budget(self, client, budget):
        assert client.get(URL, params={"budget": budget}).status_code == 422


class TestRestockOrders:
    """Test suite for submitted restocking orders."""

    def test_create_and_list(self, client):
        first = client.post("/api/restock/orders", json={"budget": 25000})
        assert first.status_code == 201
        order = first.json()
        assert order["total_cost"] <= 25000
        assert all(line["quantity"] > 0 for line in order["lines"])
        assert order["lead_time_days"] == max(line["lead_time_days"] for line in order["lines"])
        created = datetime.fromisoformat(order["created_date"])
        expected = datetime.fromisoformat(order["expected_delivery"])
        assert expected - created == timedelta(days=order["lead_time_days"])

        second = client.post("/api/restock/orders", json={"budget": 500}).json()
        listed = client.get("/api/restock/orders").json()
        assert [o["id"] for o in listed] == [second["id"], order["id"]]

    @pytest.mark.parametrize("budget", [0, -5, 1e308])
    def test_out_of_range_budget(self, client, budget):
        assert client.post("/api/restock/orders", json={"budget": budget}).status_code == 422

    def test_budget_too_small_to_order(self, client):
        assert client.post("/api/restock/orders", json={"budget": 1}).status_code == 400
        assert client.get("/api/restock/orders").json() == []
