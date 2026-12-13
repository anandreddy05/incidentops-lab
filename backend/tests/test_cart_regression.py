import uuid

def test_add_item_to_cart_for_new_user(client, admin_token):
    admin = admin_token()
    product_response = client.post(
        "/api/v1/products",
        headers={"Authorization": f"Bearer {admin}"},
        json={
            "name": "Gaming Laptop",
            "description": "High-performance gaming laptop",
            "sku": "LAPTOP-001",
            "price": "74999.99",
            "stock_quantity": 10,
            "category": "Electronics",
        },
    )
    product_id = product_response.json()["id"]
    token = client.post(
        "/api/v1/auth/register",
        json={
            "email": "newuser@example.com",
            "full_name": "New User",
            "password": "CustomerPassword123!",
        },
    )
    token = client.post(
        "/api/v1/auth/login",
        json={
            "email": "newuser@example.com",
            "password": "CustomerPassword123!",
        },
    ).json()["access_token"]
    response = client.post(
        "/api/v1/cart/items",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "product_id": product_id,
            "quantity": 2,
        },
    )
    assert response.status_code == 200
    assert response.json()["total_items"] == 2
