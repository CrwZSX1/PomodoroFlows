"""Pomodoro session endpoints + dashboard + heatmap."""
import csv
import io
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.models.board import Task
from app.models.pomodoro import PomodoroSession
from app.models.user import User
from app.schemas.pomodoro import (
    DashboardStats, HeatmapData, PomodoroComplete, PomodoroCreate, PomodoroOut,
)

router = APIRouter(prefix="/pomodoro", tags=["pomodoro"])


@router.post("/sessions", response_model=PomodoroOut, status_code=201)
def start_session(body: PomodoroCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    session = PomodoroSession(
        user_id=current_user.id,
        task_id=body.task_id,
        session_type=body.session_type,
        duration_seconds=body.duration_seconds,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@router.put("/sessions/{session_id}/complete", response_model=PomodoroOut)
def complete_session(session_id: int, body: PomodoroComplete, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    session = db.query(PomodoroSession).filter(
        PomodoroSession.id == session_id, PomodoroSession.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(404, "Session not found")
    session.completed = body.completed
    session.ended_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(session)
    return session


@router.get("/sessions", response_model=list[PomodoroOut])
def list_sessions(
    task_id: int | None = None,
    limit: int = Query(default=50, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(PomodoroSession).filter(PomodoroSession.user_id == current_user.id)
    if task_id:
        q = q.filter(PomodoroSession.task_id == task_id)
    return q.order_by(PomodoroSession.started_at.desc()).limit(limit).all()


@router.get("/dashboard", response_model=DashboardStats)
def dashboard(days: int = Query(default=14, ge=1, le=365), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    since = datetime.now(timezone.utc) - timedelta(days=days)
    sessions = db.query(PomodoroSession).filter(
        PomodoroSession.user_id == current_user.id,
        PomodoroSession.started_at >= since,
        PomodoroSession.session_type == "work",
    ).all()

    total_sessions = len(sessions)
    completed_sessions = sum(1 for s in sessions if s.completed)
    total_work_seconds = sum(s.duration_seconds for s in sessions if s.completed)
    completion_rate = (completed_sessions / total_sessions * 100) if total_sessions else 0

    day_map: dict[str, int] = {}
    for s in sessions:
        day = s.started_at.strftime("%Y-%m-%d")
        if s.completed:
            day_map[day] = day_map.get(day, 0) + 1
    sessions_by_day = [{"date": d, "count": c} for d, c in sorted(day_map.items())]

    task_counts: dict[int, int] = {}
    task_names: dict[int, str] = {}
    for s in sessions:
        if s.completed and s.task_id:
            task_counts[s.task_id] = task_counts.get(s.task_id, 0) + 1
    for tid in task_counts:
        t = db.query(Task).filter(Task.id == tid).first()
        task_names[tid] = t.title if t else f"Task #{tid}"
    top_tasks = sorted(
        [{"task_id": tid, "title": task_names[tid], "count": cnt} for tid, cnt in task_counts.items()],
        key=lambda x: x["count"], reverse=True
    )[:5]

    # Streak: consecutive days with at least one completed session
    streak = 0
    check_day = datetime.now(timezone.utc).date()
    while str(check_day) in day_map:
        streak += 1
        check_day -= timedelta(days=1)

    return DashboardStats(
        total_sessions=total_sessions,
        total_work_seconds=total_work_seconds,
        completed_sessions=completed_sessions,
        completion_rate=round(completion_rate, 1),
        sessions_by_day=sessions_by_day,
        tasks_with_most_pomodoros=top_tasks,
        current_streak=streak,
    )


@router.get("/heatmap", response_model=HeatmapData)
def heatmap(
    days: int = Query(default=365, ge=30, le=730),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return daily completed work-session counts for a calendar heatmap."""
    since = datetime.now(timezone.utc) - timedelta(days=days)
    sessions = db.query(PomodoroSession).filter(
        PomodoroSession.user_id == current_user.id,
        PomodoroSession.started_at >= since,
        PomodoroSession.session_type == "work",
        PomodoroSession.completed == True,  # noqa: E712
    ).all()

    day_map: dict[str, int] = {}
    for s in sessions:
        day = s.started_at.strftime("%Y-%m-%d")
        day_map[day] = day_map.get(day, 0) + 1

    return HeatmapData(data=day_map, max_count=max(day_map.values()) if day_map else 0)


@router.get("/export/csv")
def export_csv(days: int = Query(default=30, ge=1, le=365), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    since = datetime.now(timezone.utc) - timedelta(days=days)
    sessions = db.query(PomodoroSession).filter(
        PomodoroSession.user_id == current_user.id,
        PomodoroSession.started_at >= since,
        PomodoroSession.completed == True,  # noqa: E712
    ).order_by(PomodoroSession.started_at.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["id", "task_id", "task_title", "session_type", "duration_min", "started_at", "ended_at", "completed"])
    for s in sessions:
        task_title = ""
        if s.task_id:
            t = db.query(Task).filter(Task.id == s.task_id).first()
            task_title = t.title if t else ""
        writer.writerow([
            s.id, s.task_id or "", task_title, s.session_type,
            round(s.duration_seconds / 60, 1),
            s.started_at.isoformat(), s.ended_at.isoformat() if s.ended_at else "",
            s.completed,
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=pomodoro_export_{days}d.csv"},
    )
