from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class TaskCategory(str, Enum):
    work = "Work"
    personal = "Personal"
    study = "Study"


class PriorityLevel(str, Enum):
    high = "High"
    medium = "Medium"
    low = "Low"


class TaskStatus(str, Enum):
    todo = "Todo"
    in_progress = "In Progress"
    done = "Done"


class UserRole(str, Enum):
    admin = "admin"
    user = "user"


class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class UserOut(BaseModel):
    id: int
    username: str
    email: EmailStr
    role: UserRole

    model_config = ConfigDict(from_attributes=True)


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    csrf_token: str
    user: UserOut


class TodoBase(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    completed: bool = False
    due_date: datetime | None = None
    category: TaskCategory = TaskCategory.personal
    priority: PriorityLevel = PriorityLevel.medium
    status: TaskStatus = TaskStatus.todo


class TodoCreate(TodoBase):
    pass


class TodoUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    completed: bool | None = None
    due_date: datetime | None = None
    category: TaskCategory | None = None
    priority: PriorityLevel | None = None
    status: TaskStatus | None = None
    attachment_path: str | None = None


class Todo(TodoBase):
    id: int
    attachment_path: str | None = None
    user_id: int | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TodoPage(BaseModel):
    items: list[Todo]
    total: int
    page: int
    page_size: int
