from decimal import Decimal

from test_cart import create_customer_token, create_product


def add_to_cart(client, token, product_id, quantity=1):
    return client.post(
        "/api/v1/cart/items",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "product_id": product_id,
            "quantity": quantity,
        },
    )


def test_checkout_requires_authentication(client):
    response = client.post("/api/v1/orders/checkout")

    assert response.status_code == 401


def test_checkout_rejects_empty_cart(client):
    token = create_customer_token(client)

    response = client.post(
        "/api/v1/orders/checkout",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Cart is empty"


def test_successful_checkout(client, admin_token):
    admin = admin_token()
    product_response = create_product(client, admin, stock_quantity=10)
    assert product_response.status_code == 201

    product = product_response.json()
    product_id = product["id"]

    token = create_customer_token(client)
    headers = {"Authorization": f"Bearer {token}"}

    cart_response = add_to_cart(
        client,
        token,
        product_id,
        quantity=2,
    )
    assert cart_response.status_code == 200

    checkout_response = client.post(
        "/api/v1/orders/checkout",
        headers=headers,
    )

    assert checkout_response.status_code == 200

    order = checkout_response.json()

    assert order["status"] == "confirmed"
    assert order["payment_status"] == "succeeded"
    assert len(order["items"]) == 1

    order_item = order["items"][0]

    assert order_item["product_id"] == product_id
    assert order_item["product_name"] == product["name"]
    assert order_item["sku"] == product["sku"]
    assert order_item["quantity"] == 2

    expected_total = Decimal(order_item["unit_price"]) * 2
    assert Decimal(order["total_amount"]) == expected_total
    assert Decimal(order_item["subtotal"]) == expected_total

    # Verify inventory was deducted.
    product_after = client.get(f"/api/v1/products/{product_id}")
    assert product_after.status_code == 200
    assert product_after.json()["stock_quantity"] == 8

    # Verify the cart was cleared.
    cart_after = client.get("/api/v1/cart", headers=headers)
    assert cart_after.status_code == 200
    assert cart_after.json()["items"] == []
    assert cart_after.json()["total_items"] == 0


def test_checkout_fails_when_stock_changed_after_cart_add(
    client,
    admin_token,
):
    admin = admin_token()
    product_response = create_product(client, admin, stock_quantity=10)
    assert product_response.status_code == 201

    product_id = product_response.json()["id"]

    token = create_customer_token(client)
    headers = {"Authorization": f"Bearer {token}"}

    cart_response = add_to_cart(
        client,
        token,
        product_id,
        quantity=3,
    )
    assert cart_response.status_code == 200

    # Simulate inventory being reduced after the item entered the cart.
    update_response = client.patch(
        f"/api/v1/products/{product_id}",
        headers={"Authorization": f"Bearer {admin}"},
        json={"stock_quantity": 1},
    )
    assert update_response.status_code == 200

    checkout_response = client.post(
        "/api/v1/orders/checkout",
        headers=headers,
    )

    assert checkout_response.status_code == 409
    assert "Insufficient stock" in checkout_response.json()["detail"]

    # Cart must remain intact after the failed checkout.
    cart_after = client.get("/api/v1/cart", headers=headers)
    assert cart_after.status_code == 200
    assert cart_after.json()["total_items"] == 3

    # No stock should be deducted by the failed checkout.
    product_after = client.get(f"/api/v1/products/{product_id}")
    assert product_after.json()["stock_quantity"] == 1
