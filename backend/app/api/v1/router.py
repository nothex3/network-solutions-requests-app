from fastapi import APIRouter

from app.api.v1 import auth, health, request_items

api_router = APIRouter()
api_router.include_router(health.router, tags=["health"])
api_router.include_router(auth.router)
api_router.include_router(request_items.router)
