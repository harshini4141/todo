from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import inspect, text
from pathlib import Path
import os

from .api.v1.auth import router as auth_router
from .api.v1.todos import router as todos_router
from .database import Base, engine

Base.metadata.create_all(bind=engine)


def _ensure_todo_columns():
    inspector = inspect(engine)
    table_names = inspector.get_table_names()
    if "todos" not in table_names:
        return

    columns = {column["name"] for column in inspector.get_columns("todos")}
    statements: list[str] = []

    if "due_date" not in columns:
        statements.append("ALTER TABLE todos ADD COLUMN due_date TIMESTAMP NULL")

    if "category" not in columns:
        statements.append("ALTER TABLE todos ADD COLUMN category VARCHAR(50) NOT NULL DEFAULT 'Personal'")

    if "priority" not in columns:
        statements.append("ALTER TABLE todos ADD COLUMN priority VARCHAR(20) NOT NULL DEFAULT 'Medium'")

    if "status" not in columns:
        statements.append("ALTER TABLE todos ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'Todo'")

    if "attachment_path" not in columns:
        statements.append("ALTER TABLE todos ADD COLUMN attachment_path VARCHAR(500) NULL")

    if "user_id" not in columns:
        statements.append("ALTER TABLE todos ADD COLUMN user_id INTEGER NULL")

    if not statements:
        return

    with engine.begin() as connection:
        for statement in statements:
            connection.execute(text(statement))


_ensure_todo_columns()

app = FastAPI(title="Todo API", version="1.0.0")

cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ALLOW_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if origin.strip()
]
cors_origin_regex = os.getenv(
    "CORS_ALLOW_ORIGIN_REGEX",
    r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$|^https://.*\.vercel\.app$",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_origin_regex=cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(todos_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")

uploads_dir = Path(__file__).resolve().parent / "uploads"
uploads_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")


@app.get("/")
def health_check():
    return {"status": "ok", "message": "Todo API is running"}
