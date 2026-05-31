# 🍅 PomodoroFlow — Gestão de Tarefas + Pomodoro

Aplicação web full-stack de gestão de tarefas com timer Pomodoro integrado.

## Stack Tecnológica

| Componente | Tecnologia |
|---|---|
| Backend / API | Python 3.12 + FastAPI |
| Base de dados | SQLite via SQLAlchemy ORM |
| Autenticação | JWT com python-jose |
| Frontend | Vue 3 via CDN (sem build tools) |
| Estilos | CSS puro + variáveis CSS |
| Timer assíncrono | Web Workers (JavaScript) |
| Testes | pytest + httpx |
| Ambiente | Python venv, local |

## Funcionalidades

- ✅ Autenticação (registo, login, logout, sessão JWT + refresh)
- ✅ Quadros Kanban com colunas configuráveis
- ✅ Criação, edição, reordenação e eliminação de tarefas
- ✅ Drag & drop nativo entre colunas (HTML5 API)
- ✅ Tags por cor e filtros de prioridade
- ✅ Timer Pomodoro via Web Worker (25 min / 5 min / 15 min)
- ✅ Timer persiste ao mudar de aba (Web Worker)
- ✅ Notificações do browser no fim de cada sessão
- ✅ Histórico de sessões Pomodoro por tarefa
- ✅ Dashboard de produtividade com gráfico de barras
- ✅ Métricas: total sessões, horas de foco, streak
- ✅ Exportação CSV de sessões concluídas
- ✅ 16 testes pytest com cobertura >70% no backend

## Setup Rápido

```bash
# 1. Backend
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload   # http://localhost:8000
# Swagger UI: http://localhost:8000/docs

# 2. Frontend (noutro terminal)
cd frontend
python server.py                # http://localhost:5500

# 3. Testes
cd backend
pytest tests/ -v
```

## Estrutura do Projeto

```
pomodoro-app/
├── backend/
│   ├── app/
│   │   ├── api/           # Endpoints: auth, boards, tasks, pomodoro, tags
│   │   ├── core/          # Config, JWT security, dependencies
│   │   ├── db/            # SQLAlchemy session
│   │   ├── models/        # ORM: User, Board, Column, Task, Tag, PomodoroSession
│   │   └── schemas/       # Pydantic schemas
│   ├── tests/             # pytest tests (16 testes)
│   ├── requirements.txt
│   └── .env
└── frontend/
    ├── index.html
    ├── server.py          # Dev server
    └── src/
        ├── assets/styles.css
        ├── components/AppShell.js
        ├── router/index.js
        ├── services/http.js
        ├── views/          # Login, Register, Dashboard, Board, Pomodoro
        └── workers/pomodoro.worker.js
```

## API Endpoints

| Método | Rota | Descrição |
|---|---|---|
| POST | /auth/register | Criar conta |
| POST | /auth/login | Login (OAuth2) |
| POST | /auth/refresh | Renovar token |
| GET | /auth/me | Utilizador atual |
| GET/POST | /boards | Listar / criar quadros |
| GET/PUT/DELETE | /boards/{id} | Detalhe / editar / apagar |
| POST | /boards/{id}/columns | Criar coluna |
| POST | /tasks/column/{col_id} | Criar tarefa |
| PUT | /tasks/{id} | Editar tarefa |
| PUT | /tasks/{id}/move | Mover entre colunas |
| DELETE | /tasks/{id} | Apagar tarefa |
| POST | /pomodoro/sessions | Iniciar sessão |
| PUT | /pomodoro/sessions/{id}/complete | Concluir sessão |
| GET | /pomodoro/dashboard | Estatísticas |
| GET | /pomodoro/export/csv | Exportar CSV |
| GET/POST | /tags | Listar / criar tags |
