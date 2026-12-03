import logging
import time

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import settings

logger = logging.getLogger(__name__)

_is_sqlite = settings.DATABASE_URL.startswith("sqlite")

engine_options = {
    "pool_pre_ping": True,
}

if _is_sqlite:
    engine_options["connect_args"] = {"check_same_thread": False}
else:
    # Keep a modest per-instance pool for serverless deployments. This avoids
    # opening a large number of PostgreSQL connections from every warm instance.
    engine_options.update({
        "pool_size": 3,
        "max_overflow": 2,
        "pool_timeout": 10,
        "pool_recycle": 300,
        "pool_use_lifo": True,
        "connect_args": {"connect_timeout": 5},
    })

engine = create_engine(settings.DATABASE_URL, **engine_options)
SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


# Log only slow SQL statements. This helps distinguish a slow database query
# from time spent opening/waking a database connection.
@event.listens_for(engine, "before_cursor_execute")
def _before_cursor_execute(conn, cursor, statement, parameters, context, executemany):
    context._query_started_at = time.perf_counter()


@event.listens_for(engine, "after_cursor_execute")
def _after_cursor_execute(conn, cursor, statement, parameters, context, executemany):
    started = getattr(context, "_query_started_at", None)
    if started is None:
        return

    elapsed = time.perf_counter() - started
    if elapsed >= 0.25:
        compact_sql = " ".join(statement.split())[:300]
        logger.warning("Slow SQL query %.3fs: %s", elapsed, compact_sql)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
