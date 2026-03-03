import json
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, WebSocket, WebSocketDisconnect, status
from sqlalchemy.orm import Session

from ... import crud, schemas
from ...database import get_db
from ...models import User
from ...security import get_current_user, verify_csrf

router = APIRouter(prefix="/todos", tags=["todos"])
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        disconnected: list[WebSocket] = []
        for connection in self.active_connections:
            try:
                await connection.send_text(json.dumps(message))
            except RuntimeError:
                disconnected.append(connection)

        for connection in disconnected:
            self.disconnect(connection)


ws_manager = ConnectionManager()


@router.get("/", response_model=schemas.TodoPage)
def read_todos(
    page: int = 1,
    page_size: int = 10,
    search: str | None = None,
    completed: bool | None = None,
    priority: schemas.PriorityLevel | None = None,
    category: schemas.TaskCategory | None = None,
    status_filter: schemas.TaskStatus | None = None,
    sort_by: str = "date",
    sort_order: str = "desc",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return crud.get_todos(
        db=db,
        current_user=current_user,
        page=page,
        page_size=page_size,
        search=search,
        completed=completed,
        priority=priority.value if priority else None,
        category=category.value if category else None,
        status=status_filter.value if status_filter else None,
        sort_by=sort_by,
        sort_order=sort_order,
    )


@router.get("/{todo_id}", response_model=schemas.Todo)
def read_todo(todo_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    todo = crud.get_todo(db=db, todo_id=todo_id, current_user=current_user)
    if not todo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Todo not found")
    return todo


@router.post("/", response_model=schemas.Todo, status_code=status.HTTP_201_CREATED)
async def create_todo(
    todo: schemas.TodoCreate,
    db: Session = Depends(get_db),
    _: None = Depends(verify_csrf),
    current_user: User = Depends(get_current_user),
):
    created = crud.create_todo(db=db, todo=todo, current_user=current_user)
    await ws_manager.broadcast({"type": "todo_created", "id": created.id})
    return created


@router.put("/{todo_id}", response_model=schemas.Todo)
async def update_todo(
    todo_id: int,
    todo: schemas.TodoUpdate,
    db: Session = Depends(get_db),
    _: None = Depends(verify_csrf),
    current_user: User = Depends(get_current_user),
):
    updated_todo = crud.update_todo(db=db, todo_id=todo_id, todo_update=todo, current_user=current_user)
    if not updated_todo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Todo not found")
    await ws_manager.broadcast({"type": "todo_updated", "id": updated_todo.id})
    return updated_todo


@router.delete("/{todo_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_todo(
    todo_id: int,
    db: Session = Depends(get_db),
    _: None = Depends(verify_csrf),
    current_user: User = Depends(get_current_user),
):
    deleted_todo = crud.delete_todo(db=db, todo_id=todo_id, current_user=current_user)
    if not deleted_todo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Todo not found")
    await ws_manager.broadcast({"type": "todo_deleted", "id": todo_id})
    return None


@router.post("/{todo_id}/upload", response_model=schemas.Todo)
async def upload_attachment(
    todo_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _: None = Depends(verify_csrf),
    current_user: User = Depends(get_current_user),
):
    todo = crud.get_todo(db=db, todo_id=todo_id, current_user=current_user)
    if not todo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Todo not found")

    safe_name = f"{uuid4().hex}_{file.filename}"
    output_path = UPLOAD_DIR / safe_name
    content = await file.read()
    output_path.write_bytes(content)

    updated = crud.update_todo(
        db=db,
        todo_id=todo_id,
        current_user=current_user,
        todo_update=schemas.TodoUpdate(attachment_path=f"/uploads/{safe_name}"),
    )
    await ws_manager.broadcast({"type": "todo_uploaded", "id": todo_id})
    return updated


@router.websocket("/ws")
async def todos_websocket(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
