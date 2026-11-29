from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from incidentops_lab_api.api.schemas.order import OrderResponse
from incidentops_lab_api.core.database import get_db
from incidentops_lab_api.core.dependencies import get_current_user
from incidentops_lab_api.models.user import User
from incidentops_lab_api.services.order_service import (
    checkout,
    get_user_order,
    get_user_orders,
)

router = APIRouter(
    prefix="/orders",
    tags=["Orders"],
)


@router.post("/checkout", response_model=OrderResponse)
async def checkout_order(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    try:
        return await checkout(
            db=db,
            user_id=current_user.id,
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


@router.get("", response_model=list[OrderResponse])
async def list_orders(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    return await get_user_orders(
        db=db,
        user_id=current_user.id,
    )


@router.get("/{order_id}", response_model=OrderResponse)
async def retrieve_order(
    order_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    try:
        return await get_user_order(
            db=db,
            user_id=current_user.id,
            order_id=order_id,
        )

    except LookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
