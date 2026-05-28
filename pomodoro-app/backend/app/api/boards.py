"""Boards CRUD endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.models.board import Board, BoardColumn, Task
from app.models.user import User
from app.schemas.board import BoardCreate, BoardOut, BoardSummary, BoardUpdate, ColumnCreate, ColumnOut, ColumnUpdate

router = APIRouter(prefix="/boards", tags=["boards"])


def _own_board(board_id: int, user: User, db: Session) -> Board:
    board = db.query(Board).filter(Board.id == board_id, Board.user_id == user.id).first()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    return board


@router.get("", response_model=list[BoardSummary])
def list_boards(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    boards = db.query(Board).filter(Board.user_id == current_user.id).order_by(Board.created_at.desc()).all()
    result = []
    for b in boards:
        task_count = sum(len(col.tasks) for col in b.columns)
        result.append(BoardSummary(id=b.id, name=b.name, created_at=b.created_at, task_count=task_count))
    return result


@router.post("", response_model=BoardOut, status_code=201)
def create_board(body: BoardCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    board = Board(user_id=current_user.id, name=body.name)
    db.add(board)
    db.flush()
    # Create default Kanban columns
    for i, name in enumerate(["A fazer", "Em curso", "Concluído"]):
        db.add(BoardColumn(board_id=board.id, name=name, position=i))
    db.commit()
    db.refresh(board)
    return _board_out(board)


@router.get("/{board_id}", response_model=BoardOut)
def get_board(board_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    board = _own_board(board_id, current_user, db)
    return _board_out(board)


@router.put("/{board_id}", response_model=BoardOut)
def update_board(board_id: int, body: BoardUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    board = _own_board(board_id, current_user, db)
    if body.name is not None:
        board.name = body.name
    db.commit()
    db.refresh(board)
    return _board_out(board)


@router.delete("/{board_id}", status_code=204)
def delete_board(board_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    board = _own_board(board_id, current_user, db)
    db.delete(board)
    db.commit()


# ── Columns ────────────────────────────────────────────────────
@router.post("/{board_id}/columns", response_model=ColumnOut, status_code=201)
def add_column(board_id: int, body: ColumnCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    board = _own_board(board_id, current_user, db)
    col = BoardColumn(board_id=board.id, name=body.name, position=body.position)
    db.add(col)
    db.commit()
    db.refresh(col)
    return _col_out(col)


@router.put("/{board_id}/columns/{col_id}", response_model=ColumnOut)
def update_column(board_id: int, col_id: int, body: ColumnUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _own_board(board_id, current_user, db)
    col = db.query(BoardColumn).filter(BoardColumn.id == col_id, BoardColumn.board_id == board_id).first()
    if not col:
        raise HTTPException(404, "Column not found")
    if body.name is not None:
        col.name = body.name
    if body.position is not None:
        col.position = body.position
    db.commit()
    db.refresh(col)
    return _col_out(col)


@router.delete("/{board_id}/columns/{col_id}", status_code=204)
def delete_column(board_id: int, col_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _own_board(board_id, current_user, db)
    col = db.query(BoardColumn).filter(BoardColumn.id == col_id, BoardColumn.board_id == board_id).first()
    if not col:
        raise HTTPException(404, "Column not found")
    db.delete(col)
    db.commit()


# ── Helpers ────────────────────────────────────────────────────
def _col_out(col: BoardColumn) -> ColumnOut:
    from app.schemas.board import TaskOut
    tasks = []
    for t in col.tasks:
        from app.models.pomodoro import PomodoroSession
        from sqlalchemy import func
        session = col.board.__class__
        tasks.append(TaskOut(
            id=t.id, column_id=t.column_id, title=t.title, description=t.description,
            priority=t.priority, due_date=t.due_date, position=t.position,
            created_at=t.created_at, tags=[{"id": tg.id, "name": tg.name, "color": tg.color} for tg in t.tags],
            pomodoro_count=len([s for s in t.pomodoro_sessions if s.completed]),
        ))
    return ColumnOut(id=col.id, board_id=col.board_id, name=col.name, position=col.position, tasks=tasks)


def _board_out(board: Board) -> BoardOut:
    from app.schemas.board import ColumnOut
    cols = [_col_out(c) for c in sorted(board.columns, key=lambda c: c.position)]
    return BoardOut(id=board.id, user_id=board.user_id, name=board.name, created_at=board.created_at, columns=cols)
