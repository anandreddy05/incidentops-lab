
import asyncio

from sqlalchemy import select

from incidentops_lab_api.core.database import AsyncSessionLocal
from incidentops_lab_api.models.product import Product


PRODUCTS = [
    {
        "name": "Everyday Ceramic Mug",
        "description": "A beautifully simple ceramic mug for your morning coffee or evening tea.",
        "sku": "MAISON-MUG-001",
        "price": "599.00",
        "stock_quantity": 40,
        "category": "Everyday Objects",
        "image_url": "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=85",
    },
    {
        "name": "Minimalist Wristwatch",
        "description": "A timeless everyday watch with a clean dial and understated design.",
        "sku": "MAISON-WATCH-001",
        "price": "2499.00",
        "stock_quantity": 15,
        "category": "Personal Essentials",
        "image_url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85",
    },
    {
        "name": "Studio Headphones",
        "description": "Comfortable over-ear headphones for music, work, and quiet moments.",
        "sku": "MAISON-AUDIO-001",
        "price": "3299.00",
        "stock_quantity": 18,
        "category": "Personal Essentials",
        "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85",
    },
    {
        "name": "Classic Everyday Sneakers",
        "description": "Versatile sneakers designed to pair effortlessly with everyday outfits.",
        "sku": "MAISON-SHOES-001",
        "price": "1999.00",
        "stock_quantity": 25,
        "category": "Personal Essentials",
        "image_url": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85",
    },
    {
        "name": "Reusable Water Bottle",
        "description": "A durable reusable bottle for staying hydrated throughout the day.",
        "sku": "MAISON-BOTTLE-001",
        "price": "799.00",
        "stock_quantity": 50,
        "category": "Everyday Objects",
        "image_url": "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=85",
    },
    {
        "name": "Everyday Canvas Tote",
        "description": "A lightweight canvas tote with room for all your daily essentials.",
        "sku": "MAISON-TOTE-001",
        "price": "699.00",
        "stock_quantity": 30,
        "category": "Personal Essentials",
        "image_url": "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=900&q=85",
    },
    {
        "name": "Soft Ambient Table Lamp",
        "description": "A warm ambient lamp that brings a softer atmosphere to your space.",
        "sku": "MAISON-LAMP-001",
        "price": "1799.00",
        "stock_quantity": 12,
        "category": "Living Spaces",
        "image_url": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85",
    },
    {
        "name": "Modern Desk Organizer",
        "description": "Keep your workspace tidy with a simple and functional desk organizer.",
        "sku": "MAISON-DESK-001",
        "price": "899.00",
        "stock_quantity": 20,
        "category": "Living Spaces",
        "image_url": "https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=900&q=85",
    },
]


async def seed_products() -> None:
    inserted = 0
    skipped = 0

    async with AsyncSessionLocal() as db:
        for product_data in PRODUCTS:
            existing = await db.scalar(
                select(Product).where(Product.sku == product_data["sku"])
            )

            if existing:
                print(f"SKIP: {product_data['sku']} already exists")
                skipped += 1
                continue

            db.add(Product(**product_data))
            inserted += 1

        await db.commit()

    print(f"\nSeed complete: {inserted} inserted, {skipped} skipped.")



if __name__ == "__main__":
    import selectors

    asyncio.run(
        seed_products(),
        loop_factory=lambda: asyncio.SelectorEventLoop(
            selectors.SelectSelector()
        ),
    )

