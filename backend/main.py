from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import random
import uuid
from typing import List, Dict, Optional

app = FastAPI(title="Stadium Food Ordering API")

# 1. CORS Middleware Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for local testing
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 2. Hardcoded Data
tickets = {
    "TKT101": "Block K",
    "TKT102": "Block L",
    "DEMO99": "VIP Section"
}

# 3. In-memory store for orders and queues
orders: Dict[str, dict] = {}
stall_queues: Dict[str, int] = {
    "classic-grill": 0,
    "pizza-pavilion": 0,
    "healthy-bites": 0
}

# 4. Data Models
class LoginRequest(BaseModel):
    ticket_number: str

class OrderItem(BaseModel):
    id: int
    name: str
    quantity: int
    price: float

class OrderCreate(BaseModel):
    ticket_number: str
    stall_id: str
    items: List[OrderItem]
    total_price: float

# 5. Endpoints

@app.post("/login")
async def login(request: LoginRequest):
    ticket = request.ticket_number.upper()
    if ticket in tickets:
        return {
            "section": tickets[ticket],
            "routing_instruction": "Proceed to Concourse A"
        }
    raise HTTPException(status_code=404, detail="Invalid ticket number")

@app.get("/api/stalls/{stall_id}/menu")
async def get_stall_menu(stall_id: str):
    stall_menus = {
        "classic-grill": [
            {"id": 1, "name": "Premium Burger", "description": "Juicy beef patty - the perfect innings break fuel.", "price": 350, "image_url": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=60", "prep_time": 5},
            {"id": 2, "name": "Stadium Hot Dog", "description": "Gourmet dog for the powerplay.", "price": 180, "image_url": "https://images.unsplash.com/photo-1619740455993-9e612b1af08a?auto=format&fit=crop&w=500&q=60", "prep_time": 5},
            {"id": 3, "name": "Chilled Soda", "description": "Ice cold refreshment for the final overs.", "price": 90, "image_url": "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=500&q=60", "prep_time": 5}
        ],
        "pizza-pavilion": [
            {"id": 4, "name": "Large Pepperoni", "description": "Classic pepperoni with mozzarella - a boundary favorite.", "price": 450, "image_url": "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=500&q=60", "prep_time": 5},
            {"id": 5, "name": "Bottled Water", "description": "Pure spring water to stay hydrated in the heat.", "price": 50, "image_url": "https://images.unsplash.com/photo-1523362628745-0c137397c485?auto=format&fit=crop&w=500&q=60", "prep_time": 0}
        ],
        "healthy-bites": [
            {"id": 6, "name": "Protein Salad Bowl", "description": "Quinoa and greens for the fitness-conscious fan.", "price": 320, "image_url": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&q=60", "prep_time": 5},
            {"id": 7, "name": "Sparkling Water", "description": "Refreshing bubbly water for the VIP lounge.", "price": 80, "image_url": "https://images.unsplash.com/photo-1556881286-fc6915169721?auto=format&fit=crop&w=500&q=60", "prep_time": 0}
        ]
    }
    
    if stall_id not in stall_menus:
        raise HTTPException(status_code=404, detail="Stall not found")
        
    return stall_menus[stall_id]

@app.get("/api/stalls/{stall_id}/wait-time")
async def get_stall_wait_time(stall_id: str):
    active_orders = stall_queues.get(stall_id, 0)
    wait_time = active_orders * 5
    return {"wait_time": wait_time, "active_orders": active_orders}

@app.post("/api/orders")
async def create_full_order(order: OrderCreate):
    order_id = f"ORD-{str(uuid.uuid4())[:8].upper()}"
    
    # Increment specific stall queue
    if order.stall_id in stall_queues:
        stall_queues[order.stall_id] += 1
    
    # Base prep logic
    wait_time = random.randint(10, 20) if order.ticket_number != "DEMO99" else 10
    
    orders[order_id] = {
        "order_id": order_id,
        "ticket_number": order.ticket_number,
        "stall_id": order.stall_id,
        "section": tickets.get(order.ticket_number, "General"),
        "items": [item.dict() for item in order.items],
        "total_price": order.total_price,
        "status": "Pending",
        "estimated_wait_time": wait_time
    }
    
    return {
        "order_id": order_id,
        "message": "Order placed successfully!",
        "estimated_wait_time": wait_time
    }

@app.get("/api/route/{order_id}")
async def get_route(order_id: str):
    if order_id not in orders:
        raise HTTPException(status_code=404, detail="Order not found")
    
    order = orders[order_id]
    section = order["section"]
    stall_id = order["stall_id"]
    
    # Stall Coordinates in a 1000x1000 grid
    stall_coords = {
        "classic-grill": [800, 200],
        "pizza-pavilion": [800, 500],
        "healthy-bites": [800, 800]
    }
    
    # Random Seat Coordinates based on Block
    seed_map = {"Block K": 100, "Block L": 400, "VIP Section": 700}
    base_x = seed_map.get(section, 500)
    start_loc = [base_x + random.randint(-50, 50), 100] # Seating area
    
    end_loc = stall_coords.get(stall_id, [800, 500])
    
    # Unique Path Generation (Walking through hallways)
    concourse_y = 300
    path = [
        start_loc,
        [start_loc[0], concourse_y], # Move to hallway
        [end_loc[0], concourse_y],   # Walk along hallway
        end_loc                      # Move into stall
    ]
    
    return {
        "start_location": start_loc,
        "end_location": end_loc,
        "path": path,
        "instructions": f"Walk from {section} to the Concourse Hallway."
    }

@app.post("/api/orders/{order_id}/complete")
async def complete_order(order_id: str):
    if order_id not in orders:
        raise HTTPException(status_code=404, detail="Order not found")
    
    order = orders[order_id]
    if order["status"] != "Completed":
        order["status"] = "Completed"
        stall_id = order["stall_id"]
        if stall_id in stall_queues and stall_queues[stall_id] > 0:
            stall_queues[stall_id] -= 1
            
    return {"message": "Order completed", "stall_id": order["stall_id"], "new_queue": stall_queues.get(order["stall_id"])}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
