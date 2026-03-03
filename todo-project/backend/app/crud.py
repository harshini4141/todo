from sqlalchemy import case
from sqlalchemy.orm import Session

from . import models, schemas


def _apply_user_scope(query, current_user: models.User):
    if current_user.role == "admin":
        return query
    return query.filter(models.Todo.user_id == current_user.id)


def get_todos(
    db: Session,
    current_user: models.User,
    page: int = 1,
    page_size: int = 10,
    search: str | None = None,
    completed: bool | None = None,
    priority: str | None = None,
    category: str | None = None,
    status: str | None = None,
    sort_by: str = "date",
    sort_order: str = "desc",
):
    query = _apply_user_scope(db.query(models.Todo), current_user)

    if search:
        query = query.filter(models.Todo.title.ilike(f"%{search}%"))
    if completed is not None:
        query = query.filter(models.Todo.completed == completed)
    if priority:
        query = query.filter(models.Todo.priority == priority)
    if category:
        query = query.filter(models.Todo.category == category)
    if status:
        query = query.filter(models.Todo.status == status)

    if sort_by == "priority":
        priority_case = case(
            (models.Todo.priority == "High", 3),
            (models.Todo.priority == "Medium", 2),
            else_=1,
        )
        query = query.order_by(priority_case.asc() if sort_order == "asc" else priority_case.desc())
    elif sort_by == "status":
        status_case = case(
            (models.Todo.status == "Todo", 1),
            (models.Todo.status == "In Progress", 2),
            else_=3,
        )
        query = query.order_by(status_case.asc() if sort_order == "asc" else status_case.desc())
    else:
        query = query.order_by(models.Todo.due_date.asc() if sort_order == "asc" else models.Todo.due_date.desc())

    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return {"items": items, "total": total, "page": page, "page_size": page_size}


def get_todo(db: Session, todo_id: int, current_user: models.User):
    query = _apply_user_scope(db.query(models.Todo), current_user)
    return query.filter(models.Todo.id == todo_id).first()


def create_todo(db: Session, todo: schemas.TodoCreate, current_user: models.User):
    normalized_status = todo.status.value
    normalized_completed = normalized_status == "Done" or todo.completed
    db_todo = models.Todo(
        title=todo.title,
        description=todo.description,
        completed=normalized_completed,
        due_date=todo.due_date,
        category=todo.category.value,
        priority=todo.priority.value,
        status=normalized_status,
        user_id=current_user.id,
    )
    db.add(db_todo)
    db.commit()
    db.refresh(db_todo)
    return db_todo


def update_todo(db: Session, todo_id: int, todo_update: schemas.TodoUpdate, current_user: models.User):
    db_todo = get_todo(db, todo_id, current_user)
    if not db_todo:
        return None

    updates = todo_update.model_dump(exclude_unset=True)
    if "category" in updates and updates["category"] is not None:
        updates["category"] = updates["category"].value
    if "priority" in updates and updates["priority"] is not None:
        updates["priority"] = updates["priority"].value
    if "status" in updates and updates["status"] is not None:
        updates["status"] = updates["status"].value

    if "status" in updates:
        updates["completed"] = updates["status"] == "Done"
    elif "completed" in updates:
        updates["status"] = "Done" if updates["completed"] else db_todo.status

    for field, value in updates.items():
        setattr(db_todo, field, value)

    db.commit()
    db.refresh(db_todo)
    return db_todo


def delete_todo(db: Session, todo_id: int, current_user: models.User):
    db_todo = get_todo(db, todo_id, current_user)
    if not db_todo:
        return None

    db.delete(db_todo)
    db.commit()
    return db_todo
