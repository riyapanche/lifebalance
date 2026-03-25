# Life Balance - A Goal Hierarchy & Task Management Web App

A mobile-friendly web app inspired by Life Balance by Llamagraphics, built entirely in Go with a clean, intuitive UI for managing life goals, sub-goals, tasks, and contexts.

## Features

1. **Goal Hierarchy**: Build your life in an outline/tree format with 3–7 top-level goals, each with nested sub-goals and tasks.

2. **Pie Chart Visualization**: See a visual pie chart showing the relative importance and progress of top-level goals—highlighting imbalance between stated priorities and real activity.

3. **Smart To-Do List with Fuzzy Logic**: Tasks are automatically sorted by balancing importance, approaching deadlines, assigned context, and task neglect.

4. **Contexts/Places**: Tag tasks with contexts (e.g., "computer", "home", "errands") and filter to see only what's relevant to your current location.

5. **Clean Sidebar UI**: Collapsible goal tree on the left and main content area on the right, fully responsive for mobile.

## Tech Stack

- **Backend**: Go with `net/http` standard library
- **Database**: SQLite (with `mattn/go-sqlite3`)
- **Frontend**: HTML templates with Tailwind CSS
- **Styling**: Tailwind CSS (CDN)
- **Charting**: Chart.js for pie chart visualization
- **JavaScript**: Vanilla JS only (no frameworks)

## Project Structure

```
lifebalance/
├── cmd/
│   └── main.go              # Entry point
├── internal/
│   ├── db/
│   │   └── sqlite.go        # Database initialization & schema
│   ├── handlers/
│   │   ├── handlers.go      # Page & CRUD handlers
│   │   └── api.go           # API endpoints
│   └── models/
│       └── models.go        # Data structures
├── static/
│   ├── css/
│   │   └── style.css        # Custom styles
│   └── js/
│       └── app.js           # Client-side logic
├── templates/
│   ├── base.html            # Base layout
│   ├── index.html           # Homepage
│   └── modals.html          # Modal dialogs
├── go.mod                   # Go module file
├── go.sum                   # Dependency lock file (auto-generated)
├── .gitignore
└── README.md
```

## Installation & Setup

### Prerequisites

- Go 1.21 or later
- Git (optional)

### Steps

1. **Clone or navigate to the project directory**:
   ```powershell
   cd "c:\Users\riyam\Year 2\CS 141\lifebalance"
   ```

2. **Download dependencies**:
   ```powershell
   go mod download
   ```
   This will fetch `github.com/mattn/go-sqlite3` and update `go.sum`.

3. **Build the project** (optional—or run directly):
   ```powershell
   go build -o lifebalance.exe ./cmd
   ```

4. **Run the server**:
   ```powershell
   go run ./cmd/main.go
   ```
   Or if you built it:
   ```powershell
   .\lifebalance.exe
   ```

5. **Open in browser**:
   Navigate to `http://localhost:8080` in your web browser.

## Usage

### Creating Goals
- Click **+ Add** in the Goals sidebar to create a new top-level goal
- Set a title, description, and priority (1–10)

### Adding Sub-Goals & Tasks
- Click the **+ Add sub-goal** button under any goal to create a sub-goal
- Click **+ Add task** under any sub-goal to add a specific task
- Each task can have:
  - Title & description
  - Priority level (1–10)
  - Due date
  - Context/place assignment

### Managing Tasks
- Check off tasks as you complete them
- The pie chart updates automatically to show your progress
- Delete tasks as needed

### Contexts/Places
- Create contexts like "Computer", "Home", "Errands" from the sidebar
- Assign tasks to contexts for location-based filtering
- Click a context to filter your to-do list

### Pie Chart
- The doughnut chart shows the distribution and progress of your top-level goals
- Updates in real-time as you mark tasks complete

## API Endpoints

### Goals
- `POST /api/goals` — Create a new goal

### Sub-Goals
- `POST /api/goals/{goalID}/sub-goals` — Create a sub-goal

### Tasks
- `POST /api/sub-goals/{subGoalID}/tasks` — Create a task
- `POST /api/tasks/{taskID}/toggle` — Mark a task complete/incomplete
- `DELETE /api/tasks/{taskID}` — Delete a task

### Contexts
- `POST /api/contexts` — Create a new context

## Database Schema

### `contexts`
- `id` (INTEGER PRIMARY KEY)
- `name` (TEXT UNIQUE)

### `goals`
- `id` (INTEGER PRIMARY KEY)
- `title`, `description` (TEXT)
- `priority`, `importance`, `progress` (INTEGER/REAL)
- `created_at` (DATETIME)

### `sub_goals`
- `id` (INTEGER PRIMARY KEY)
- `goal_id` (FOREIGN KEY)
- `title`, `description` (TEXT)
- `progress` (REAL)
- `created_at` (DATETIME)

### `tasks`
- `id` (INTEGER PRIMARY KEY)
- `sub_goal_id` (FOREIGN KEY)
- `title`, `description` (TEXT)
- `priority` (INTEGER)
- `context_id` (FOREIGN KEY)
- `completed` (BOOLEAN)
- `due_date`, `created_at`, `last_worked_at` (DATETIME)
- `time_spent` (INTEGER, in minutes)

## Customization

### Styling
Modify `static/css/style.css` to customize the look. The app uses Tailwind CSS utility classes via CDN.

### Colors & Theme
- Edit the `backgroundColor` array in `static/js/app.js` under `initializeChart()` to customize the pie chart colors
- Use Tailwind's dark mode classes (prefixed with `dark:`) for dark theme support

### Database
The SQLite database is created automatically at `lifebalance.db` on first run.

## Future Enhancements

- [ ] Fuzzy logic scoring for smart task sorting (by importance, urgency, neglect)
- [ ] Time tracking for completed tasks
- [ ] Recurring tasks
- [ ] Goal/task templates
- [ ] Export to CSV/PDF
- [ ] Dark mode toggle
- [ ] User authentication (multi-user support)
- [ ] Undo/redo functionality
- [ ] Keyboard shortcuts

## Troubleshooting

### "database is locked"
If you get a database lock error, ensure no other instance of the app is running on the same database file.

### Port already in use
If port 8080 is in use, edit `cmd/main.go` and change the `port` variable to an available port (e.g., `:8081`).

### Template errors
Ensure the `templates/` directory is in your working directory when running the app, or adjust the template path in `internal/handlers/handlers.go`.

## License

This project is open-source and free to use and modify.

## Credits

Inspired by **Life Balance** by Llamagraphics—a macOS/iOS app for goal hierarchy and task management.
