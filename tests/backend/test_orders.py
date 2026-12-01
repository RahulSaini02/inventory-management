"""
Tests for order, report filtering and period handling.
"""
import pytest


class TestOrdersEndpoints:
    """Test suite for order endpoints."""

    def test_order_ids_and_numbers_are_unique(self, client):
        orders = client.get("/api/orders").json()
        assert len({o["id"] for o in orders}) == len(orders)
        assert len({o["order_number"] for o in orders}) == len(orders)

    def test_get_orders_multiple_filters(self, client):
        data = client.get("/api/orders?warehouse=Tokyo&status=delivered&month=2025-01").json()
        assert data
        for order in data:
            assert order["warehouse"] == "Tokyo"
            assert order["status"] == "Delivered"
            assert order["order_date"].startswith("2025-01")

    def test_quarter_equals_sum_of_its_months(self, client):
        quarter = client.get("/api/orders?month=Q1-2025").json()
        months = sum(len(client.get(f"/api/orders?month=2025-0{m}").json()) for m in (1, 2, 3))
        assert len(quarter) == months > 0

    def test_period_with_no_orders_is_empty(self, client):
        assert client.get("/api/orders?month=Q1-2026").json() == []

    @pytest.mark.parametrize("month", ["Q5-2025", "Q1", "-1", "T1", "2025", "03", "2025-13", "garbage"])
    def test_invalid_month_is_rejected(self, client, month):
        for path in ("/api/orders", "/api/dashboard/summary", "/api/reports/quarterly"):
            assert client.get(path, params={"month": month}).status_code == 400

    def test_delivered_orders_have_delivery_date(self, client):
        for order in client.get("/api/orders?status=Delivered").json():
            assert order["actual_delivery"]


class TestReportEndpoints:
    """Test suite for report endpoints."""

    @pytest.mark.parametrize("query", ["", "?warehouse=Tokyo", "?category=Sensors&status=Delivered", "?month=Q2-2025"])
    def test_reports_match_filtered_orders(self, client, query):
        orders = client.get(f"/api/orders{query}").json()
        quarterly = client.get(f"/api/reports/quarterly{query}").json()
        monthly = client.get(f"/api/reports/monthly-trends{query}").json()
        assert sum(q["total_orders"] for q in quarterly) == len(orders)
        assert sum(m["order_count"] for m in monthly) == len(orders)


    def test_monthly_trends_has_no_gaps(self, client):
        rows = client.get("/api/reports/monthly-trends?warehouse=Tokyo&category=Sensors&status=Backordered").json()
        numbers = [int(r["month"][:4]) * 12 + int(r["month"][5:]) for r in rows]
        assert len(numbers) > 1
        assert numbers == list(range(numbers[0], numbers[-1] + 1))


class TestDataIntegrity:
    """Cross-file checks on the mock data."""

    def test_demand_and_backlog_skus_exist_in_inventory(self, client):
        skus = {i["sku"] for i in client.get("/api/inventory").json()}
        for path in ("/api/demand", "/api/backlog"):
            assert {r["item_sku"] for r in client.get(path).json()} <= skus

    def test_backlog_references_backordered_orders(self, client):
        backordered = {o["order_number"] for o in client.get("/api/orders?status=Backordered").json()}
        assert {b["order_id"] for b in client.get("/api/backlog").json()} <= backordered

    def test_spending_figures_agree(self, client):
        summary = client.get("/api/spending/summary").json()
        monthly = client.get("/api/spending/monthly").json()
        assert summary["total_procurement_cost"] == sum(m["procurement"] for m in monthly)
        assert summary["total_labor_cost"] == sum(m["labor"] for m in monthly)
        categories = client.get("/api/spending/categories").json()
        assert abs(sum(c["percentage"] for c in categories) - 100) < 0.01
