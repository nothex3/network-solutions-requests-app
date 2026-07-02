from collections.abc import Sequence

from sqlalchemy import Select, case, func, or_, select
from sqlalchemy.orm import Session

from app.models.request_item import RequestItem, RequestPriority, RequestStatus
from app.schemas.request_item import RequestItemCreate, RequestItemSortField, RequestItemUpdate, SortOrder


PRIORITY_ORDER = case(
    (RequestItem.priority == RequestPriority.LOW, 1),
    (RequestItem.priority == RequestPriority.NORMAL, 2),
    (RequestItem.priority == RequestPriority.HIGH, 3),
    else_=0,
)


def _apply_filters(
    statement: Select[tuple[RequestItem]],
    *,
    status: RequestStatus | None = None,
    priority: RequestPriority | None = None,
    search: str | None = None,
) -> Select[tuple[RequestItem]]:
    if status is not None:
        statement = statement.where(RequestItem.status == status)

    if priority is not None:
        statement = statement.where(RequestItem.priority == priority)

    if search:
        search_pattern = f"%{search}%"
        statement = statement.where(
            or_(
                RequestItem.title.ilike(search_pattern),
                RequestItem.description.ilike(search_pattern),
            ),
        )

    return statement


def _apply_sorting(
    statement: Select[tuple[RequestItem]],
    *,
    sort_by: RequestItemSortField = RequestItemSortField.CREATED_AT,
    sort_order: SortOrder = SortOrder.DESC,
) -> Select[tuple[RequestItem]]:
    if sort_by == RequestItemSortField.PRIORITY:
        sort_expression = PRIORITY_ORDER
    else:
        sort_expression = RequestItem.created_at

    if sort_order == SortOrder.ASC:
        sort_expression = sort_expression.asc()
        id_sort = RequestItem.id.asc()
    else:
        sort_expression = sort_expression.desc()
        id_sort = RequestItem.id.desc()

    return statement.order_by(sort_expression, id_sort)


def count_request_items(
    db: Session,
    *,
    status: RequestStatus | None = None,
    priority: RequestPriority | None = None,
    search: str | None = None,
) -> int:
    filtered_statement = _apply_filters(
        select(RequestItem),
        status=status,
        priority=priority,
        search=search,
    ).subquery()
    statement = select(func.count()).select_from(filtered_statement)
    return db.scalar(statement) or 0


def list_request_items(
    db: Session,
    *,
    offset: int = 0,
    limit: int = 20,
    status: RequestStatus | None = None,
    priority: RequestPriority | None = None,
    search: str | None = None,
    sort_by: RequestItemSortField = RequestItemSortField.CREATED_AT,
    sort_order: SortOrder = SortOrder.DESC,
) -> Sequence[RequestItem]:
    statement = select(RequestItem)
    statement = _apply_filters(
        statement,
        status=status,
        priority=priority,
        search=search,
    )
    statement = _apply_sorting(statement, sort_by=sort_by, sort_order=sort_order)
    statement = statement.offset(offset).limit(limit)
    return db.scalars(statement).all()


def get_request_item(db: Session, request_id: int) -> RequestItem | None:
    return db.get(RequestItem, request_id)


def create_request_item(db: Session, request_in: RequestItemCreate) -> RequestItem:
    db_request = RequestItem(**request_in.model_dump())
    db.add(db_request)
    db.commit()
    db.refresh(db_request)
    return db_request


def update_request_item(
    db: Session,
    db_request: RequestItem,
    request_in: RequestItemUpdate,
) -> RequestItem:
    update_data = request_in.model_dump(exclude_unset=True)

    for field_name, value in update_data.items():
        setattr(db_request, field_name, value)

    db.add(db_request)
    db.commit()
    db.refresh(db_request)
    return db_request


def delete_request_item(db: Session, db_request: RequestItem) -> None:
    db.delete(db_request)
    db.commit()
