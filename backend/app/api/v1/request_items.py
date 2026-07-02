from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.security import require_admin
from app.crud import request_items as request_items_crud
from app.db.database import get_db
from app.models.request_item import RequestItem, RequestPriority, RequestStatus
from app.schemas.request_item import (
    RequestItemCreate,
    RequestItemListResponse,
    RequestItemRead,
    RequestItemSortField,
    RequestItemStatusUpdate,
    RequestItemUpdate,
    SortOrder,
)

router = APIRouter(prefix="/requests", tags=["requests"])

DbSession = Annotated[Session, Depends(get_db)]
AdminUser = Annotated[dict, Depends(require_admin)]


BUSINESS_RULE_CONFLICT = status.HTTP_409_CONFLICT


def get_request_or_404(db: Session, request_id: int) -> RequestItem:
    request_item = request_items_crud.get_request_item(db, request_id)
    if request_item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Request item not found",
        )
    return request_item


def ensure_request_is_editable(request_item: RequestItem) -> None:
    if request_item.status == RequestStatus.DONE:
        raise HTTPException(
            status_code=BUSINESS_RULE_CONFLICT,
            detail="Request item with status 'done' cannot be edited",
        )


def ensure_request_can_be_deleted(request_item: RequestItem) -> None:
    if request_item.status == RequestStatus.DONE:
        raise HTTPException(
            status_code=BUSINESS_RULE_CONFLICT,
            detail="Request item with status 'done' cannot be deleted",
        )


def ensure_status_transition_is_allowed(
    request_item: RequestItem,
    next_status: RequestStatus,
) -> None:
    if request_item.status == RequestStatus.DONE and next_status != RequestStatus.DONE:
        raise HTTPException(
            status_code=BUSINESS_RULE_CONFLICT,
            detail="Request item with status 'done' cannot be moved back to another status",
        )


def normalize_search_query(search: str | None) -> str | None:
    if search is None:
        return None

    normalized_search = search.strip()
    return normalized_search or None


@router.post("", response_model=RequestItemRead, status_code=status.HTTP_201_CREATED)
def create_request_item(request_in: RequestItemCreate, db: DbSession):
    return request_items_crud.create_request_item(db, request_in)


@router.get("", response_model=RequestItemListResponse)
def list_request_items(
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
    request_status: Annotated[
        RequestStatus | None,
        Query(alias="status", description="Filter by request status"),
    ] = None,
    priority: Annotated[
        RequestPriority | None,
        Query(description="Filter by request priority"),
    ] = None,
    search: Annotated[
        str | None,
        Query(max_length=120, description="Search by title and description"),
    ] = None,
    sort_by: Annotated[
        RequestItemSortField,
        Query(description="Sort field: created_at or priority"),
    ] = RequestItemSortField.CREATED_AT,
    sort_order: Annotated[
        SortOrder,
        Query(description="Sort direction: asc or desc"),
    ] = SortOrder.DESC,
):
    normalized_search = normalize_search_query(search)

    items = request_items_crud.list_request_items(
        db,
        offset=offset,
        limit=limit,
        status=request_status,
        priority=priority,
        search=normalized_search,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    total = request_items_crud.count_request_items(
        db,
        status=request_status,
        priority=priority,
        search=normalized_search,
    )

    return RequestItemListResponse(
        items=items,
        total=total,
        limit=limit,
        offset=offset,
        has_next=offset + limit < total,
        has_previous=offset > 0,
    )


@router.get("/{request_id}", response_model=RequestItemRead)
def read_request_item(request_id: int, db: DbSession):
    return get_request_or_404(db, request_id)


@router.patch("/{request_id}", response_model=RequestItemRead)
def update_request_item(request_id: int, request_in: RequestItemUpdate, db: DbSession):
    request_item = get_request_or_404(db, request_id)
    ensure_request_is_editable(request_item)
    return request_items_crud.update_request_item(db, request_item, request_in)


@router.patch("/{request_id}/status", response_model=RequestItemRead)
def update_request_item_status(
    request_id: int,
    request_in: RequestItemStatusUpdate,
    db: DbSession,
):
    request_item = get_request_or_404(db, request_id)
    ensure_status_transition_is_allowed(request_item, request_in.status)

    if request_item.status == request_in.status:
        return request_item

    update_data = RequestItemUpdate(status=request_in.status)
    return request_items_crud.update_request_item(db, request_item, update_data)


@router.delete("/{request_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_request_item(request_id: int, db: DbSession, _admin: AdminUser):
    request_item = get_request_or_404(db, request_id)
    ensure_request_can_be_deleted(request_item)
    request_items_crud.delete_request_item(db, request_item)
    return None
