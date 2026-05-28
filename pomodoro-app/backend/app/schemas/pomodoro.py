"""Pomodoro session schemas with validation."""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, field_validator

VALID_SESSION_TYPES = {"work", "short_break", "long_break"}


class PomodoroCreate(BaseModel):
    task_id: Optional[int] = None
    session_type: str = "work"
    duration_seconds: int = 1500

    @field_validator("session_type")
    @classmethod
    def session_type_valid(cls, v: str) -> str:
        if v not in VALID_SESSION_TYPES:
            raise ValueError(f"session_type must be one of {sorted(VALID_SESSION_TYPES)}")
        return v

    @field_validator("duration_seconds")
    @classmethod
    def duration_valid(cls, v: int) -> int:
        if not 60 <= v <= 7200:
            raise ValueError("duration_seconds must be between 60 and 7200")
        return v


class PomodoroComplete(BaseModel):
    completed: bool = True


class PomodoroOut(BaseModel):
    id: int
    user_id: int
    task_id: Optional[int]
    session_type: str
    duration_seconds: int
    started_at: datetime
    ended_at: Optional[datetime]
    completed: bool
    model_config = {"from_attributes": True}


class DashboardStats(BaseModel):
    total_sessions: int
    total_work_seconds: int
    completed_sessions: int
    completion_rate: float
    sessions_by_day: list[dict]
    tasks_with_most_pomodoros: list[dict]
    current_streak: int


class HeatmapData(BaseModel):
    data: dict[str, int]
    max_count: int
