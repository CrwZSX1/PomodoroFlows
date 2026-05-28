"""Task CRUD and move endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.models.board import Board, BoardColumn, Tag, Task
from app.models.user import User
from app.schemas.board import TaskCreate, TaskMove, TaskOut, TaskUpdate

router = APIRouter(prefix="/tasks", tags=["tasks"])


def _resolve_task(task_id: int, user: User, db: Session) -> Task:
    task = db.query(Task).join(BoardColumn).join(Board).filter(
        Task.id == task_id, Board.user_id == user.id
    ).first()
    if not task:
        raise HTTPException(404, "Task not found")
    return task


def _task_out(t: Task) -> TaskOut:
    return TaskOut(
        id=t.id, column_id=t.column_id, title=t.title, description=t.description,
        priority=t.priority, due_date=t.due_date, position=t.position,
        created_at=t.created_at,
        tags=[{"id": tg.id, "name": tg.name, "color": tg.color} for tg in t.tags],
        pomodoro_count=len([s for s in t.pomodoro_sessions if s.completed]),
    )


@router.post("/column/{col_id}", response_model=TaskOut, status_code=201)
def create_task(col_id: int, body: TaskCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    col = db.query(BoardColumn).join(Board).filter(
        BoardColumn.id == col_id, Board.user_id == current_user.id
    ).first()
    if not col:
        raise HTTPException(404, "Column not found")
    task = Task(
        column_id=col_id, title=body.title, description=body.description,
        priority=body.priority, due_date=body.due_date,
        position=len(col.tasks),
    )
    if body.tag_ids:
        task.tags = db.query(Tag).filter(Tag.id.in_(body.tag_ids)).all()
    db.add(task)
    db.commit()
    db.refresh(task)
    return _task_out(task)


@router.get("/{task_id}", response_model=TaskOut)
def get_task(task_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _task_out(_resolve_task(task_id, current_user, db))


@router.put("/{task_id}", response_model=TaskOut)
def update_task(task_id: int, body: TaskUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = _resolve_task(task_id, current_user, db)
    if body.title is not None:
        task.title = body.title
    if body.description is not None:
        task.description = body.description
    if body.priority is not None:
        task.priority = body.priority
    if body.due_date is not None:
        task.due_date = body.due_date
    if body.tag_ids is not None:
        task.tags = db.query(Tag).filter(Tag.id.in_(body.tag_ids)).all()
    db.commit()
    db.refresh(task)
    return _task_out(task)


@router.put("/{task_id}/move", response_model=TaskOut)
def move_task(task_id: int, body: TaskMove, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = _resolve_task(task_id, current_user, db)
    # Verify the target column belongs to same user
    col = db.query(BoardColumn).join(Board).filter(
        BoardColumn.id == body.column_id, Board.user_id == current_user.id
    ).first()
    if not col:
        raise HTTPException(404, "Target column not found")
    task.column_id = body.column_id
    task.position = body.position
    db.commit()
    db.refresh(task)
    return _task_out(task)


@router.delete("/{task_id}", status_code=204)
def delete_task(task_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = _resolve_task(task_id, current_user, db)
    db.delete(task)
    db.commit()
