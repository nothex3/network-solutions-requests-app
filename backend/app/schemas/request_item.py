from datetime import UTC, datetime
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field, field_serializer, model_validator

from app.models.request_item import RequestPriority, RequestStatus


class RequestItemSortField(StrEnum):
    CREATED_AT = "created_at"
    PRIORITY = "priority"


class SortOrder(StrEnum):
    ASC = "asc"
    DESC = "desc"


class RequestItemBase(BaseModel):
    title: str = Field(min_length=3, max_length=120)
    description: str | None = Field(default=None, max_length=1000)
    priority: RequestPriority = RequestPriority.NORMAL


class RequestItemCreate(RequestItemBase):
    status: RequestStatus = RequestStatus.NEW


class RequestItemUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=120)
    description: str | None = Field(default=None, max_length=1000)
    status: RequestStatus | None = None
    priority: RequestPriority | None = None

    @model_validator(mode="after")
    def ensure_at_least_one_field(self) -> "RequestItemUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided for update")
        return self


class RequestItemStatusUpdate(BaseModel):
    status: RequestStatus


class RequestItemRead(BaseModel):
    id: int
    title: str
    description: str | None
    status: RequestStatus
    priority: RequestPriority
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("created_at", "updated_at")
    def serialize_datetime_as_utc(self, value: datetime) -> str:
        if value.tzinfo is None:
            value = value.replace(tzinfo=UTC)
        else:
            value = value.astimezone(UTC)

        return value.isoformat().replace("+00:00", "Z")


class RequestItemListResponse(BaseModel):
    items: list[RequestItemRead]
    total: int
    limit: int
    offset: int
    has_next: bool
    has_previous: bool
