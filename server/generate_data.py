"""
Script to generate sample data spread across all months of 2025

WARNING: this overwrites data/orders.json with a different set from the committed
one. data/backlog_items.json refers to specific committed orders and must be
realigned afterwards.
"""
import json
import random
from pathlib import Path
from datetime import datetime, timedelta

BASE_DIR = Path(__file__).resolve().parent
random.seed(2025)  # same output on every run

# Product catalog comes from inventory so order SKUs always exist there
products = [
    {"sku": i["sku"], "name": i["name"], "category": i["category"], "price": i["unit_cost"]}
    for i in json.loads((BASE_DIR / "data" / "inventory.json").read_text())
]

customers = [
    "Acme Manufacturing Corp", "TechBuild Industries", "Global Parts Ltd",
    "Precision Tools Inc", "Industrial Solutions Inc", "MegaCorp Industries",
    "BuildTech Co", "FastAssembly Ltd", "Quality Parts LLC", "Superior Manufacturing",
    "PrecisionWorks Inc", "Elite Systems Corp", "Advanced Components Inc",
    "ProManufacturing LLC", "TechSolutions Group", "Innovative Parts Co",
    "Premier Industries", "Dynamic Systems Ltd", "Quantum Manufacturing",
    "Apex Engineering", "Titan Products Inc", "Vanguard Systems",
    "Omega Manufacturing", "Fusion Industries", "Stellar Components Ltd",
    "Nexus Engineering", "Cascade Manufacturing", "Horizon Technologies",
    "Summit Parts Corp", "Velocity Industries"
]

warehouses = ["San Francisco", "London", "Tokyo"]
statuses = ["Delivered", "Shipped", "Processing", "Backordered"]

# Generate orders for each month of 2025
orders = []
order_id = 1

for month in range(1, 13):  # Jan to Dec
    # Generate 8-12 orders per month
    num_orders = random.randint(8, 12)

    for _ in range(num_orders):
        # Random day in the month
        day = random.randint(1, 28)  # Using 28 to avoid month-end issues
        hour = random.randint(8, 17)
        minute = random.randint(0, 59)

        order_date = f"2025-{month:02d}-{day:02d}T{hour:02d}:{minute:02d}:00"

        # Expected delivery 7-14 days later
        order_datetime = datetime(2025, month, day, hour, minute)
        delivery_days = random.randint(7, 14)
        expected_delivery = order_datetime + timedelta(days=delivery_days)

        # Determine status based on date (earlier orders more likely to be delivered)
        if month <= 8:
            status = random.choices(statuses, weights=[70, 20, 5, 5])[0]
        elif month <= 10:
            status = random.choices(statuses, weights=[40, 40, 15, 5])[0]
        else:
            status = random.choices(statuses, weights=[10, 30, 40, 20])[0]

        # Select 1-3 products for the order
        num_items = random.randint(1, 3)
        order_products = random.sample(products, num_items)

        items = []
        total_value = 0
        primary_category = None

        for product in order_products:
            quantity = random.randint(50, 1000)
            item_value = quantity * product["price"]
            total_value += item_value

            if primary_category is None:
                primary_category = product["category"]

            items.append({
                "sku": product["sku"],
                "name": product["name"],
                "quantity": quantity,
                "unit_price": product["price"]
            })

        warehouse = random.choice(warehouses)

        order = {
            "id": str(order_id),
            "order_number": f"ORD-2025-{order_id:04d}",
            "customer": random.choice(customers),
            "items": items,
            "status": status,
            "warehouse": warehouse,
            "category": primary_category,
            "order_date": order_date,
            "expected_delivery": expected_delivery.strftime("%Y-%m-%dT%H:%M:%S"),
            "total_value": round(total_value, 2)
        }

        if status == "Delivered":
            actual_delivery = order_datetime + timedelta(days=random.randint(6, delivery_days + 2))
            order["actual_delivery"] = actual_delivery.strftime("%Y-%m-%dT%H:%M:%S")

        orders.append(order)
        order_id += 1

# Save to file
with open(BASE_DIR / 'data' / 'orders.json', 'w') as f:
    json.dump(orders, f, indent=2)

print(f"Generated {len(orders)} orders across 12 months of 2025")

# Count orders per month
from collections import defaultdict
orders_per_month = defaultdict(int)
for order in orders:
    month = order['order_date'][5:7]
    orders_per_month[month] += 1

print("\nOrders per month:")
for month in sorted(orders_per_month.keys()):
    print(f"  {month}: {orders_per_month[month]} orders")
