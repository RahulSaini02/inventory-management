import re
from datetime import date, datetime, timedelta
from itertools import count

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Literal, Optional
from pydantic import BaseModel, Field
from mock_data import inventory_items, orders, demand_forecasts, backlog_items, spending_summary, monthly_spending, category_spending, recent_transactions, purchase_orders

app = FastAPI(title="Factory Inventory Management System")

# Quarter mapping for date filtering
QUARTER_MAP = {
    'Q1-2025': ['2025-01', '2025-02', '2025-03'],
    'Q2-2025': ['2025-04', '2025-05', '2025-06'],
    'Q3-2025': ['2025-07', '2025-08', '2025-09'],
    'Q4-2025': ['2025-10', '2025-11', '2025-12']
}

MONTH_PATTERN = re.compile(r'\d{4}-(0[1-9]|1[0-2])')
QUARTER_PATTERN = re.compile(r'Q([1-4])-(\d{4})')

def months_for_period(period: str) -> set:
    """Expand 'YYYY-MM' or 'Qn-YYYY' into a set of 'YYYY-MM' strings"""
    if MONTH_PATTERN.fullmatch(period):
        return {period}
    if period in QUARTER_MAP:
        return set(QUARTER_MAP[period])
    quarter = QUARTER_PATTERN.fullmatch(period)
    if quarter:
        first = (int(quarter[1]) - 1) * 3 + 1
        return {f'{quarter[2]}-{m:02d}' for m in range(first, first + 3)}
    raise HTTPException(status_code=400, detail=f"Invalid month '{period}'. Use YYYY-MM or Qn-YYYY.")

def filter_by_month(items: list, month: Optional[str]) -> list:
    """Filter items by month/quarter based on order_date field"""
    if not month or month == 'all':
        return items

    # Compare the YYYY-MM prefix only; a substring match would also hit days and times
    months = months_for_period(month)
    return [item for item in items if (item.get('order_date') or '')[:7] in months]

def apply_filters(items: list, warehouse: Optional[str] = None, category: Optional[str] = None,
                 status: Optional[str] = None) -> list:
    """Apply common filters to a list of items"""
    filtered = items

    if warehouse and warehouse != 'all':
        filtered = [item for item in filtered if item.get('warehouse') == warehouse]

    if category and category != 'all':
        filtered = [item for item in filtered if (item.get('category') or '').lower() == category.lower()]

    if status and status != 'all':
        filtered = [item for item in filtered if (item.get('status') or '').lower() == status.lower()]

    return filtered

# CORS middleware
# Only the local Vite dev server may call the API: it has write endpoints and no auth.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Data models
class InventoryItem(BaseModel):
    id: str
    sku: str
    name: str
    category: str
    warehouse: str
    quantity_on_hand: int
    reorder_point: int
    unit_cost: float
    location: str
    last_updated: str

class Order(BaseModel):
    id: str
    order_number: str
    customer: str
    items: List[dict]
    status: str
    order_date: str
    expected_delivery: str
    total_value: float
    actual_delivery: Optional[str] = None
    warehouse: Optional[str] = None
    category: Optional[str] = None

class DemandForecast(BaseModel):
    id: str
    item_sku: str
    item_name: str
    current_demand: int
    forecasted_demand: int
    trend: str
    period: str

class BacklogItem(BaseModel):
    id: str
    order_id: str
    item_sku: str
    item_name: str
    quantity_needed: int
    quantity_available: int
    days_delayed: int
    priority: str
    has_purchase_order: Optional[bool] = False
    warehouse: Optional[str] = None
    category: Optional[str] = None
    expected_date: Optional[str] = None

class PurchaseOrder(BaseModel):
    id: str
    backlog_item_id: str
    supplier_name: str
    quantity: int
    unit_cost: float
    expected_delivery_date: str
    status: str
    created_date: str
    notes: Optional[str] = None

class CreatePurchaseOrderRequest(BaseModel):
    backlog_item_id: str
    supplier_name: str = Field(min_length=1, max_length=200)
    quantity: int = Field(gt=0)
    unit_cost: float = Field(gt=0)
    expected_delivery_date: date
    notes: Optional[str] = Field(default=None, max_length=1000)

class Task(BaseModel):
    id: str
    title: str
    priority: str
    dueDate: str
    status: str

class CreateTaskRequest(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    priority: Literal['high', 'medium', 'low'] = 'medium'
    dueDate: date

# Far above any real order, and small enough that converting to cents cannot overflow
MAX_RESTOCK_BUDGET = 1e12

class RestockLine(BaseModel):
    sku: str
    name: str
    category: str
    warehouse: str
    trend: str
    quantity_on_hand: int
    reorder_point: int
    forecasted_demand: int
    shortfall: int
    quantity: int
    unit_cost: float
    line_cost: float
    lead_time_days: int

class RestockRecommendations(BaseModel):
    budget: float
    total_cost: float
    remaining_budget: float
    full_coverage_cost: float
    lines: List[RestockLine]

class CreateRestockOrderRequest(BaseModel):
    budget: float = Field(gt=0, le=MAX_RESTOCK_BUDGET, allow_inf_nan=False)
    warehouse: Optional[str] = None
    category: Optional[str] = None

class RestockOrder(BaseModel):
    id: str
    order_number: str
    status: str
    created_date: str
    expected_delivery: str
    lead_time_days: int
    total_cost: float
    lines: List[RestockLine]

# Demo assumption: the mock data has no supplier lead times, so they are fixed per category
LEAD_TIME_DAYS = {
    'Power Supplies': 7,
    'Sensors': 10,
    'Controllers': 12,
    'Circuit Boards': 14,
    'Actuators': 21,
}
DEFAULT_LEAD_TIME_DAYS = 14
TREND_RANK = {'increasing': 0, 'stable': 1, 'decreasing': 2}

# Restocking orders live in memory only, like tasks
restock_orders: list = []
restock_order_ids = count(1)

def recommend_restock(budget: float, warehouse: Optional[str] = None, category: Optional[str] = None) -> dict:
    """Spend a budget on the most urgent shortfalls in the demand forecast"""
    stock = {item["sku"]: item for item in apply_filters(inventory_items, warehouse, category)}

    candidates = []
    for forecast in demand_forecasts:
        item = stock.get(forecast["item_sku"])
        if not item:
            continue
        # Enough to meet forecast demand and still be left holding the reorder point
        shortfall = forecast["forecasted_demand"] + item["reorder_point"] - item["quantity_on_hand"]
        if shortfall <= 0:
            continue
        candidates.append({
            "sku": item["sku"],
            "name": item["name"],
            "category": item["category"],
            "warehouse": item["warehouse"],
            "trend": forecast["trend"],
            "quantity_on_hand": item["quantity_on_hand"],
            "reorder_point": item["reorder_point"],
            "forecasted_demand": forecast["forecasted_demand"],
            "shortfall": shortfall,
            "unit_cost": item["unit_cost"],
            "lead_time_days": LEAD_TIME_DAYS.get(item["category"], DEFAULT_LEAD_TIME_DAYS),
        })

    # Urgency: already at/below reorder point, then demand trend, then size of the gap
    candidates.sort(key=lambda c: (
        c["quantity_on_hand"] > c["reorder_point"],
        TREND_RANK.get(c["trend"], len(TREND_RANK)),
        -c["shortfall"],
        c["sku"],
    ))

    # Money is handled in whole cents so float error cannot overspend or drop a unit
    budget_cents = int(round(budget * 100, 4))
    remaining = budget_cents
    full_coverage = 0
    for line in candidates:
        unit_cents = round(line["unit_cost"] * 100)
        full_coverage += unit_cents * line["shortfall"]
        # Partial quantities are allowed; an unaffordable item does not stop cheaper ones
        line["quantity"] = min(line["shortfall"], remaining // unit_cents)
        line["line_cost"] = line["quantity"] * unit_cents / 100
        remaining -= line["quantity"] * unit_cents

    return {
        "budget": budget,
        "total_cost": (budget_cents - remaining) / 100,
        "remaining_budget": remaining / 100,
        "full_coverage_cost": full_coverage / 100,
        "lines": candidates,
    }

# Tasks live in memory only, like the rest of the mock data
tasks: list = []
task_ids = count(1)
purchase_order_ids = count(len(purchase_orders) + 1)

# API endpoints
@app.get("/")
def root():
    return {"message": "Factory Inventory Management System API", "version": "1.0.0"}

@app.get("/api/inventory", response_model=List[InventoryItem])
def get_inventory(
    warehouse: Optional[str] = None,
    category: Optional[str] = None
):
    """Get all inventory items with optional filtering"""
    return apply_filters(inventory_items, warehouse, category)

@app.get("/api/inventory/{item_id}", response_model=InventoryItem)
def get_inventory_item(item_id: str):
    """Get a specific inventory item"""
    item = next((item for item in inventory_items if item["id"] == item_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

@app.get("/api/orders", response_model=List[Order])
def get_orders(
    warehouse: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    month: Optional[str] = None
):
    """Get all orders with optional filtering"""
    filtered_orders = apply_filters(orders, warehouse, category, status)
    filtered_orders = filter_by_month(filtered_orders, month)
    return filtered_orders

@app.get("/api/orders/{order_id}", response_model=Order)
def get_order(order_id: str):
    """Get a specific order"""
    order = next((order for order in orders if order["id"] == order_id), None)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@app.get("/api/demand", response_model=List[DemandForecast])
def get_demand_forecasts():
    """Get demand forecasts"""
    return demand_forecasts

@app.get("/api/backlog", response_model=List[BacklogItem])
def get_backlog():
    """Get backlog items with purchase order status"""
    # Add has_purchase_order flag to each backlog item
    result = []
    for item in backlog_items:
        item_dict = dict(item)
        # Check if this backlog item has a purchase order
        has_po = any(po["backlog_item_id"] == item["id"] for po in purchase_orders)
        item_dict["has_purchase_order"] = has_po
        result.append(item_dict)
    return result

@app.post("/api/purchase-orders", response_model=PurchaseOrder, status_code=201)
def create_purchase_order(request: CreatePurchaseOrderRequest):
    """Create a purchase order for a backlog item"""
    if not any(item["id"] == request.backlog_item_id for item in backlog_items):
        raise HTTPException(status_code=404, detail="Backlog item not found")
    if any(po["backlog_item_id"] == request.backlog_item_id for po in purchase_orders):
        raise HTTPException(status_code=409, detail="A purchase order already exists for this backlog item")

    order = {
        **request.model_dump(mode="json"),
        "id": f"PO-{next(purchase_order_ids):04d}",
        "status": "Pending",
        "created_date": datetime.now().isoformat(timespec="seconds"),
    }
    purchase_orders.append(order)
    return order

@app.get("/api/purchase-orders/{backlog_item_id}", response_model=PurchaseOrder)
def get_purchase_order(backlog_item_id: str):
    """Get the purchase order for a backlog item"""
    order = next((po for po in purchase_orders if po["backlog_item_id"] == backlog_item_id), None)
    if not order:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return order

@app.get("/api/restock/recommendations", response_model=RestockRecommendations)
def get_restock_recommendations(
    budget: float = Query(ge=0, le=MAX_RESTOCK_BUDGET, allow_inf_nan=False),
    warehouse: Optional[str] = None,
    category: Optional[str] = None
):
    """Recommend items to restock within a budget"""
    return recommend_restock(budget, warehouse, category)

@app.get("/api/restock/orders", response_model=List[RestockOrder])
def get_restock_orders():
    """Get submitted restocking orders, newest first"""
    return restock_orders

@app.post("/api/restock/orders", response_model=RestockOrder, status_code=201)
def create_restock_order(request: CreateRestockOrderRequest):
    """Submit a restocking order for the recommendations at this budget"""
    # Lines are recomputed here so the client cannot choose prices or quantities
    recommendation = recommend_restock(request.budget, request.warehouse, request.category)
    lines = [line for line in recommendation["lines"] if line["quantity"] > 0]
    if not lines:
        raise HTTPException(status_code=400, detail="Nothing to order within this budget")

    number = next(restock_order_ids)
    created = datetime.now()
    # The order is complete only when its slowest line arrives
    lead_time = max(line["lead_time_days"] for line in lines)
    order = {
        "id": f"restock-{number}",
        "order_number": f"RST-{number:04d}",
        "status": "Submitted",
        "created_date": created.isoformat(timespec="seconds"),
        "expected_delivery": (created + timedelta(days=lead_time)).isoformat(timespec="seconds"),
        "lead_time_days": lead_time,
        "total_cost": recommendation["total_cost"],
        "lines": lines,
    }
    restock_orders.insert(0, order)
    return order

def find_task(task_id: str) -> dict:
    task = next((task for task in tasks if task["id"] == task_id), None)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@app.get("/api/tasks", response_model=List[Task])
def get_tasks():
    """Get user-created tasks, newest first"""
    return tasks

@app.post("/api/tasks", response_model=Task, status_code=201)
def create_task(request: CreateTaskRequest):
    """Create a task"""
    # The prefix keeps ids distinct from the client's built-in numeric task ids
    task = {**request.model_dump(mode="json"), "id": f"task-{next(task_ids)}", "status": "pending"}
    tasks.insert(0, task)
    return task

@app.patch("/api/tasks/{task_id}", response_model=Task)
def toggle_task(task_id: str):
    """Toggle a task between pending and completed"""
    task = find_task(task_id)
    task["status"] = "completed" if task["status"] == "pending" else "pending"
    return task

@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: str):
    """Delete a task"""
    tasks.remove(find_task(task_id))
    return {"message": "Task deleted"}

@app.get("/api/dashboard/summary")
def get_dashboard_summary(
    warehouse: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    month: Optional[str] = None
):
    """Get summary statistics for dashboard with optional filtering"""
    # Filter inventory
    filtered_inventory = apply_filters(inventory_items, warehouse, category)

    # Filter orders
    filtered_orders = apply_filters(orders, warehouse, category, status)
    filtered_orders = filter_by_month(filtered_orders, month)

    total_inventory_value = sum(item["quantity_on_hand"] * item["unit_cost"] for item in filtered_inventory)
    low_stock_items = len([item for item in filtered_inventory if item["quantity_on_hand"] <= item["reorder_point"]])
    pending_orders = len([order for order in filtered_orders if order["status"] in ["Processing", "Backordered"]])
    total_backlog_items = len(apply_filters(backlog_items, warehouse, category))

    return {
        "total_inventory_value": round(total_inventory_value, 2),
        "low_stock_items": low_stock_items,
        "pending_orders": pending_orders,
        "total_backlog_items": total_backlog_items,
        "total_orders_value": sum(order["total_value"] for order in filtered_orders)
    }

@app.get("/api/spending/summary")
def get_spending_summary():
    """Get spending summary statistics"""
    return spending_summary

@app.get("/api/spending/monthly")
def get_monthly_spending():
    """Get monthly spending breakdown"""
    return monthly_spending

@app.get("/api/spending/categories")
def get_category_spending():
    """Get spending by category"""
    return category_spending

@app.get("/api/spending/transactions")
def get_recent_transactions():
    """Get recent transactions"""
    return recent_transactions

def filtered_orders_for_report(warehouse, category, status, month) -> list:
    return filter_by_month(apply_filters(orders, warehouse, category, status), month)

@app.get("/api/reports/quarterly")
def get_quarterly_reports(
    warehouse: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    month: Optional[str] = None
):
    """Get quarterly performance reports"""
    # Calculate quarterly statistics from orders
    quarters = {}

    for order in filtered_orders_for_report(warehouse, category, status, month):
        order_month = (order.get('order_date') or '')[:7]
        if not MONTH_PATTERN.fullmatch(order_month):
            continue
        year, month_number = order_month.split('-')
        quarter = f'Q{(int(month_number) - 1) // 3 + 1}-{year}'

        if quarter not in quarters:
            quarters[quarter] = {
                'quarter': quarter,
                'total_orders': 0,
                'total_revenue': 0,
                'delivered_orders': 0,
                'avg_order_value': 0
            }

        quarters[quarter]['total_orders'] += 1
        quarters[quarter]['total_revenue'] += order.get('total_value', 0)
        if order.get('status') == 'Delivered':
            quarters[quarter]['delivered_orders'] += 1

    # Calculate averages and fulfillment rate
    result = []
    for data in quarters.values():
        data['total_revenue'] = round(data['total_revenue'], 2)
        data['avg_order_value'] = round(data['total_revenue'] / data['total_orders'], 2)
        data['fulfillment_rate'] = round((data['delivered_orders'] / data['total_orders']) * 100, 1)
        result.append(data)

    # Sort by year, then quarter
    result.sort(key=lambda x: (x['quarter'][3:], x['quarter'][:2]))
    return result

@app.get("/api/reports/monthly-trends")
def get_monthly_trends(
    warehouse: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    month: Optional[str] = None
):
    """Get month-over-month trends"""
    months = {}

    for order in filtered_orders_for_report(warehouse, category, status, month):
        order_month = (order.get('order_date') or '')[:7]
        if not order_month:
            continue

        if order_month not in months:
            months[order_month] = {
                'month': order_month,
                'order_count': 0,
                'revenue': 0,
                'delivered_count': 0
            }

        months[order_month]['order_count'] += 1
        months[order_month]['revenue'] += order.get('total_value', 0)
        if order.get('status') == 'Delivered':
            months[order_month]['delivered_count'] += 1

    # Zero-fill quiet months so month-over-month always compares adjacent months
    if months:
        year, month_number = map(int, min(months).split('-'))
        last = max(months)
        while (key := f'{year}-{month_number:02d}') < last:
            months.setdefault(key, {'month': key, 'order_count': 0, 'revenue': 0, 'delivered_count': 0})
            year, month_number = (year + 1, 1) if month_number == 12 else (year, month_number + 1)

    # Convert to list and sort
    result = list(months.values())
    for data in result:
        data['revenue'] = round(data['revenue'], 2)
    result.sort(key=lambda x: x['month'])
    return result

if __name__ == "__main__":
    import uvicorn
    # Loopback only, so the unauthenticated API is not reachable from the network
    uvicorn.run(app, host="127.0.0.1", port=8001)
