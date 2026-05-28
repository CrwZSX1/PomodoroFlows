"""Board, Column, Task, Tag schemas with strict validation."""
import re
from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, field_validator


# ── Tag ──────────────────────────────────────────────
class TagCreate(BaseModel):
    name: str
    color: str = "#6b7280"

    @field_validator("name")
    @classmethod
    def name_valid(cls, v: str) -> str:
        v = v.strip()
        if not 1 <= len(v) <= 50:
            raise ValueError("Tag name must be 1-50 characters")
        return v

    @field_validator("color")
    @classmethod
    def color_valid(cls, v: str) -> str:
        if not re.match(r"^#[0-9a-fA-F]{6}$", v):
            raise ValueError("Color must be a valid hex code (e.g. #ff0000)")
        return v.lower()


class TagOut(BaseModel):
    id: int
    name: str
    color: str
    model_config = {"from_attributes": True}


# ── Task ─────────────────────────────────────────────
VALID_PRIORITIES = {"urgent", "high", "medium", "low"}


class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    priority: str = "medium"
    due_date: Optional[datetime] = None
    tag_ids: list[int] = []

    @field_validator("title")
    @classmethod
    def title_valid(cls, v: str) -> str:
        v = v.strip()
        if not 1 <= len(v) <= 200:
            raise ValueError("Title must be 1-200 characters")
        return v

    @field_validator("description")
    @classmethod
    def description_valid(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and len(v) > 2000:
            raise ValueError("Description must be at most 2000 characters")
        return v

    @field_validator("priority")
    @classmethod
    def priority_valid(cls, v: str) -> str:
        if v not in VALID_PRIORITIES:
            raise ValueError(f"Priority must be one of {sorted(VALID_PRIORITIES)}")
        return v


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[datetime] = None
    tag_ids: Optional[list[int]] = None

    @field_validator("title")
    @classmethod
    def title_valid(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            v = v.strip()
            if not 1 <= len(v) <= 200:
                raise ValueError("Title must be 1-200 characters")
        return v

    @field_validator("description")
    @classmethod
    def description_valid(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and len(v) > 2000:
            raise ValueError("Description must be at most 2000 characters")
        return v

    @field_validator("priority")
    @classmethod
    def priority_valid(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in VALID_PRIORITIES:
            raise ValueError(f"Priority must be one of {sorted(VALID_PRIORITIES)}")
        return v


class TaskMove(BaseModel):
    column_id: int
    position: int = 0


class TaskOut(BaseModel):
    id: int
    column_id: int
    title: str
    description: Optional[str]
    priority: str
    due_date: Optional[datetime]
    position: int
    created_at: datetime
    tags: list[TagOut] = []
    pomodoro_count: int = 0
    model_config = {"from_attributes": True}


# ── Column ───────────────────────────────────────────
class ColumnCreate(BaseModel):
    name: str
    position: int = 0

    @field_validator("name")
    @classmethod
    def name_valid(cls, v: str) -> str:
        v = v.strip()
        if not 1 <= len(v) <= 80:
            raise ValueError("Column name must be 1-80 characters")
        return v


class ColumnUpdate(BaseModel):
    name: Optional[str] = None
    position: Optional[int] = None

    @field_validator("name")
    @classmethod
    def name_valid(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            v = v.strip()
            if not 1 <= len(v) <= 80:
                raise ValueError("Column name must be 1-80 characters")
        return v


class ColumnOut(BaseModel):
    id: int
    board_id: int
    name: str
    position: int
    tasks: list[TaskOut] = []
    model_config = {"from_attributes": True}


# ── Board ────────────────────────────────────────────
class BoardCreate(BaseModel):
    name: str

    @field_validator("name")
    @classmethod
    def name_valid(cls, v: str) -> str:
        v = v.strip()
        if not 1 <= len(v) <= 120:
            raise ValueError("Board name must be 1-120 characters")
        return v


class BoardUpdate(BaseModel):
    name: Optional[str] = None

    @field_validator("name")
    @classmethod
    def name_valid(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            v = v.strip()
            if not 1 <= len(v) <= 120:
                raise ValueError("Board name must be 1-120 characters")
        return v


class BoardOut(BaseModel):
    id: int
    user_id: int
    name: str
    created_at: datetime
    columns: list[ColumnOut] = []
    model_config = {"from_attributes": True}


class BoardSummary(BaseModel):
    id: int
    name: str
    created_at: datetime
    task_count: int = 0
    model_config = {"from_attributes": True}
