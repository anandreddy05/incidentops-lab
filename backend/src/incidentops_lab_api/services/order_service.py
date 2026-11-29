from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from incidentops_lab_api.api.schemas.enums import (
    OrderStatus,
    PaymentStatus,
)
from incidentops_lab_api.api.schemas.order import OrderResponse
from incidentops_lab_api.models.cart import Cart
from incidentops_lab_api.models.order import Order
from incidentops_lab_api.models.order_item import OrderItem
from incidentops_lab_api.models.product import Product


async def checkout(
    db: AsyncSession,
    user_id: UUID,
    payment_succeeds: bool = True,
) -> OrderResponse:
    try:
        # Get the customer's cart and its items.
        cart_result = await db.execute(
            select(Cart)
            .where(Cart.user_id == user_id)
            .options(selectinload(Cart.items))
        )
        cart = cart_result.scalar_one_or_none()

        if cart is None or not cart.items:
            raise ValueError("Cart is empty")

        # Lock products in a consistent order to reduce deadlock risk.
        product_ids = sorted(
            {item.product_id for item in cart.items},
            key=str,
        )

        product_result = await db.execute(
            select(Product)
            .where(Product.id.in_(product_ids))
            .order_by(Product.id)
            .with_for_update()
        )
        products = {product.id: product for product in product_result.scalars().all()}

        # Validate availability and stock before creating the order.
        for cart_item in cart.items:
            product = products.get(cart_item.product_id)

            if product is None or not product.is_active:
                raise ValueError(f"Product unavailable: {cart_item.product_id}")

            if cart_item.quantity > product.stock_quantity:
                raise ValueError(f"Insufficient stock for {product.name}")

        # Calculate the total using database product prices.
        total_amount = sum(
            (products[item.product_id].price * item.quantity for item in cart.items),
            start=products[product_ids[0]].price * 0,
        )

        order = Order(
            user_id=user_id,
            status=OrderStatus.PENDING,
            payment_status=PaymentStatus.PENDING,
            total_amount=total_amount,
        )

        db.add(order)

        # Create historical snapshots for every purchased item.
        for cart_item in cart.items:
            product = products[cart_item.product_id]

            order.items.append(
                OrderItem(
                    product_id=product.id,
                    product_name=product.name,
                    sku=product.sku,
                    unit_price=product.price,
                    quantity=cart_item.quantity,
                )
            )

        await db.flush()

        # Simulated payment failure: preserve cart and stock.
        if not payment_succeeds:
            order.status = OrderStatus.CANCELLED
            order.payment_status = PaymentStatus.FAILED

            await db.commit()

            result = await db.execute(
                select(Order)
                .where(Order.id == order.id)
                .options(selectinload(Order.items))
            )
            saved_order = result.scalar_one()

            return OrderResponse.model_validate(saved_order)

        # Payment succeeded: deduct stock and clear the cart.
        for cart_item in cart.items:
            product = products[cart_item.product_id]
            product.stock_quantity -= cart_item.quantity

        order.status = OrderStatus.CONFIRMED
        order.payment_status = PaymentStatus.SUCCEEDED

        for cart_item in list(cart.items):
            await db.delete(cart_item)

        await db.commit()

        result = await db.execute(
            select(Order).where(Order.id == order.id).options(selectinload(Order.items))
        )
        saved_order = result.scalar_one()

        return OrderResponse.model_validate(saved_order)

    except Exception:
        await db.rollback()
        raise


async def get_user_orders(
    db: AsyncSession,
    user_id: UUID,
) -> list[OrderResponse]:
    result = await db.execute(
        select(Order)
        .where(Order.user_id == user_id)
        .options(selectinload(Order.items))
        .order_by(Order.created_at.desc())
    )

    orders = result.scalars().all()

    return [OrderResponse.model_validate(order) for order in orders]


async def get_user_order(
    db: AsyncSession,
    user_id: UUID,
    order_id: UUID,
) -> OrderResponse:
    result = await db.execute(
        select(Order)
        .where(
            Order.id == order_id,
            Order.user_id == user_id,
        )
        .options(selectinload(Order.items))
    )

    order = result.scalar_one_or_none()

    if order is None:
        raise LookupError("Order not found")

    return OrderResponse.model_validate(order)
