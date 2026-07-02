from app.db.database import Base, engine
from app.models.request_item import RequestItem


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
