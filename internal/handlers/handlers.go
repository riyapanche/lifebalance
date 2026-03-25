package handlers

import (
	"database/sql"
	"encoding/json"
	"html/template"
	"lifebalance/internal/db"
	"lifebalance/internal/models"
	"log"
	"net/http"
	"time"
)

type ChartData struct {
	Name  string `json:"name"`
	Count int    `json:"count"`
	Color string `json:"color"`
	ID    int    `json:"id"`
}

type PageData struct {
	Goals          []models.Goal
	Tasks          []models.Task
	CompletedTasks []models.Task
	TodayDate      string        // For UI display
	ChartData      []ChartData   // For pie chart
	GoalColors     map[int]string // Map of goal ID to color
}

var tmpl *template.Template

// InitTemplates loads all HTML templates
func InitTemplates() error {
	var err error
	funcMap := template.FuncMap{
		"marshalJSON": func(v interface{}) template.JS {
			b, _ := json.Marshal(v)
			return template.JS(b)
		},
	}
	tmpl, err = template.New("").Funcs(funcMap).ParseGlob("templates/*.html")
	if err != nil {
		return err
	}
	return nil
}

// HomeHandler renders the homepage
func HomeHandler(w http.ResponseWriter, r *http.Request) {
	if r.URL.Path != "/" {
		http.NotFound(w, r)
		return
	}

	// Fetch all goals with sub-goals and tasks
	goals, err := GetAllGoals()
	if err != nil {
		log.Printf("Error fetching goals: %v\n", err)
		http.Error(w, "Error loading goals", http.StatusInternalServerError)
		return
	}

	// Fetch all active tasks sorted by importance and due date
	tasks, err := GetAllTasks()
	if err != nil {
		log.Printf("Error fetching tasks: %v\n", err)
		http.Error(w, "Error loading tasks", http.StatusInternalServerError)
		return
	}

	// Fetch completed tasks
	completedTasks, err := GetCompletedTasks()
	if err != nil {
		log.Printf("Error fetching completed tasks: %v\n", err)
		completedTasks = []models.Task{} // Empty list on error
	}

	// Build chart data with goal names and task counts (ALL tasks - active AND completed)
	chartDataMap := make(map[int]int)
	
	// Count active tasks
	for _, task := range tasks {
		chartDataMap[task.GoalID]++
	}
	
	// Count completed tasks
	for _, task := range completedTasks {
		chartDataMap[task.GoalID]++
	}

	// Purple color palette
	purpleColors := []string{"#7C3AED", "#A78BFA", "#C4B5FD", "#6D28D9", "#8B5CF6"}
	goalColors := make(map[int]string)

	// Recalculate goal progress based on total completed vs all tasks
	for i, goal := range goals {
		completed, total, err := GetGoalTaskStats(goal.ID)
		if err == nil && total > 0 {
			goals[i].Progress = float64(completed) / float64(total) * 100
		} else {
			goals[i].Progress = 0
		}
	}

	var chartData []ChartData
	for i, goal := range goals {
		color := purpleColors[i%len(purpleColors)]
		goalColors[goal.ID] = color
		
		// Include goal in chart if it has any tasks (active or completed)
		if count, exists := chartDataMap[goal.ID]; exists && count > 0 {
			chartData = append(chartData, ChartData{
				Name:  goal.Title,
				Count: count,
				Color: color,
				ID:    goal.ID,
			})
		}
	}

	log.Printf("Goal chart data: %+v", chartData)

	data := PageData{
		Goals:          goals,
		Tasks:          tasks,
		CompletedTasks: completedTasks,
		TodayDate:      time.Now().Format("Monday, January 2"),
		ChartData:      chartData,
		GoalColors:     goalColors,
	}

	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	if err := tmpl.ExecuteTemplate(w, "index.html", data); err != nil {
		log.Printf("Error rendering template: %v\n", err)
	}
}

// ============ DATABASE QUERY FUNCTIONS ============

// GetAllGoals fetches all goals with their sub-goals
func GetAllGoals() ([]models.Goal, error) {
	rows, err := db.DB.Query(`
		SELECT id, title, description, priority, importance, progress, created_at
		FROM goals
		ORDER BY priority DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var goals []models.Goal
	for rows.Next() {
		var goal models.Goal
		if err := rows.Scan(&goal.ID, &goal.Title, &goal.Description, &goal.Priority, &goal.Importance, &goal.Progress, &goal.CreatedAt); err != nil {
			return nil, err
		}

		// Fetch sub-goals
		subGoals, err := GetSubGoalsByGoalID(goal.ID)
		if err != nil {
			return nil, err
		}
		goal.SubGoals = subGoals

		goals = append(goals, goal)
	}

	return goals, rows.Err()
}

// GetSubGoalsByGoalID fetches sub-goals for a given goal
func GetSubGoalsByGoalID(goalID int) ([]models.SubGoal, error) {
	rows, err := db.DB.Query(`
		SELECT id, goal_id, title, description, progress, created_at
		FROM sub_goals
		WHERE goal_id = ?
		ORDER BY created_at
	`, goalID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var subGoals []models.SubGoal
	for rows.Next() {
		var sg models.SubGoal
		if err := rows.Scan(&sg.ID, &sg.GoalID, &sg.Title, &sg.Description, &sg.Progress, &sg.CreatedAt); err != nil {
			return nil, err
		}
		subGoals = append(subGoals, sg)
	}

	return subGoals, rows.Err()
}

// GetAllTasks fetches all tasks sorted by completion status, importance, and due date
func GetAllTasks() ([]models.Task, error) {
	rows, err := db.DB.Query(`
		SELECT t.id, t.goal_id, t.title, t.importance, t.completed, t.due_date, t.created_at, g.title
		FROM tasks t
		LEFT JOIN goals g ON t.goal_id = g.id
		WHERE t.completed = 0
		ORDER BY 
			CASE t.importance 
				WHEN 'high' THEN 1 
				WHEN 'medium' THEN 2 
				ELSE 3 
			END,
			CASE WHEN t.due_date IS NOT NULL THEN 0 ELSE 1 END,
			t.due_date ASC,
			t.created_at ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tasks []models.Task
	for rows.Next() {
		var task models.Task
		var dueDate sql.NullTime
		var goalTitle sql.NullString

		if err := rows.Scan(&task.ID, &task.GoalID, &task.Title, &task.Importance, &task.Completed, &dueDate, &task.CreatedAt, &goalTitle); err != nil {
			return nil, err
		}

		if dueDate.Valid {
			task.DueDate = &dueDate.Time
		}

		if goalTitle.Valid {
			task.GoalTitle = goalTitle.String
		}

		tasks = append(tasks, task)
	}

	return tasks, rows.Err()
}

// GetCompletedTasks fetches all completed tasks
func GetCompletedTasks() ([]models.Task, error) {
	rows, err := db.DB.Query(`
		SELECT t.id, t.goal_id, t.title, t.importance, t.completed, t.due_date, t.created_at, g.title
		FROM tasks t
		LEFT JOIN goals g ON t.goal_id = g.id
		WHERE t.completed = 1
		ORDER BY t.created_at DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tasks []models.Task
	for rows.Next() {
		var task models.Task
		var dueDate sql.NullTime
		var goalTitle sql.NullString

		if err := rows.Scan(&task.ID, &task.GoalID, &task.Title, &task.Importance, &task.Completed, &dueDate, &task.CreatedAt, &goalTitle); err != nil {
			return nil, err
		}

		if dueDate.Valid {
			task.DueDate = &dueDate.Time
		}

		if goalTitle.Valid {
			task.GoalTitle = goalTitle.String
		}

		tasks = append(tasks, task)
	}

	return tasks, rows.Err()
}
func GetGoalByID(goalID int) (*models.Goal, error) {
	var goal models.Goal
	err := db.DB.QueryRow(`
		SELECT id, title, description, priority, importance, progress, created_at
		FROM goals
		WHERE id = ?
	`, goalID).Scan(&goal.ID, &goal.Title, &goal.Description, &goal.Priority, &goal.Importance, &goal.Progress, &goal.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &goal, nil
}

// CreateGoal creates a new goal
func CreateGoal(title, description string, priority int) (int, error) {
	result, err := db.DB.Exec(
		"INSERT INTO goals (title, description, priority) VALUES (?, ?, ?)",
		title, description, priority,
	)
	if err != nil {
		return 0, err
	}
	id, err := result.LastInsertId()
	return int(id), err
}

// UpdateGoal updates an existing goal
func UpdateGoal(goalID int, title, description string, priority int) error {
	_, err := db.DB.Exec(
		"UPDATE goals SET title = ?, description = ?, priority = ? WHERE id = ?",
		title, description, priority, goalID,
	)
	return err
}

// DeleteGoal deletes a goal and all its sub-goals and tasks
func DeleteGoal(goalID int) error {
	// Start a transaction for cascade delete
	tx, err := db.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// First delete all tasks associated with this goal
	_, err = tx.Exec("DELETE FROM tasks WHERE goal_id = ?", goalID)
	if err != nil {
		log.Printf("Error deleting tasks for goal %d: %v\n", goalID, err)
		return err
	}

	// Then delete all sub-goals associated with this goal
	_, err = tx.Exec("DELETE FROM sub_goals WHERE goal_id = ?", goalID)
	if err != nil {
		log.Printf("Error deleting sub-goals for goal %d: %v\n", goalID, err)
		return err
	}

	// Finally delete the goal itself
	_, err = tx.Exec("DELETE FROM goals WHERE id = ?", goalID)
	if err != nil {
		log.Printf("Error deleting goal %d: %v\n", goalID, err)
		return err
	}

	// Commit transaction
	return tx.Commit()
}

// CreateSubGoal creates a new sub-goal
func CreateSubGoal(goalID int, title, description string) (int, error) {
	result, err := db.DB.Exec(
		"INSERT INTO sub_goals (goal_id, title, description) VALUES (?, ?, ?)",
		goalID, title, description,
	)
	if err != nil {
		return 0, err
	}
	id, err := result.LastInsertId()
	return int(id), err
}

// UpdateSubGoal updates an existing sub-goal
func UpdateSubGoal(subGoalID int, title, description string) error {
	_, err := db.DB.Exec(
		"UPDATE sub_goals SET title = ?, description = ? WHERE id = ?",
		title, description, subGoalID,
	)
	return err
}

// DeleteSubGoal deletes a sub-goal and all its tasks
func DeleteSubGoal(subGoalID int) error {
	_, err := db.DB.Exec("DELETE FROM sub_goals WHERE id = ?", subGoalID)
	return err
}

// CreateTask creates a new task
func CreateTask(goalID int, title, importance string, dueDate *time.Time) (int, error) {
	result, err := db.DB.Exec(
		"INSERT INTO tasks (goal_id, title, importance, due_date) VALUES (?, ?, ?, ?)",
		goalID, title, importance, dueDate,
	)
	if err != nil {
		return 0, err
	}
	id, err := result.LastInsertId()
	return int(id), err
}

// UpdateTask updates an existing task
func UpdateTask(taskID int, title string, importance string, dueDate *time.Time) error {
	_, err := db.DB.Exec(
		"UPDATE tasks SET title = ?, importance = ?, due_date = ? WHERE id = ?",
		title, importance, dueDate, taskID,
	)
	return err
}

// CompleteTask marks a task as completed
func CompleteTask(taskID int, completed bool) error {
	_, err := db.DB.Exec(
		"UPDATE tasks SET completed = ? WHERE id = ?",
		completed, taskID,
	)
	return err
}

// ToggleTask toggles the completed state of a task and returns the new state
func ToggleTask(taskID int) (bool, error) {
	var completed bool
	err := db.DB.QueryRow("SELECT completed FROM tasks WHERE id = ?", taskID).Scan(&completed)
	if err != nil {
		return false, err
	}
	
	newCompleted := !completed
	_, err = db.DB.Exec(
		"UPDATE tasks SET completed = ? WHERE id = ?",
		newCompleted, taskID,
	)
	return newCompleted, err
}

// GetTaskByID fetches a single task with goal title
func GetTaskByID(taskID int) (*models.Task, error) {
	var task models.Task
	var dueDate sql.NullTime
	var goalTitle sql.NullString
	
	err := db.DB.QueryRow(`
		SELECT t.id, t.goal_id, t.title, t.importance, t.completed, t.due_date, t.created_at, g.title
		FROM tasks t
		LEFT JOIN goals g ON t.goal_id = g.id
		WHERE t.id = ?
	`, taskID).Scan(&task.ID, &task.GoalID, &task.Title, &task.Importance, &task.Completed, &dueDate, &task.CreatedAt, &goalTitle)
	
	if err != nil {
		return nil, err
	}
	
	if dueDate.Valid {
		task.DueDate = &dueDate.Time
	}
	if goalTitle.Valid {
		task.GoalTitle = goalTitle.String
	}
	
	return &task, nil
}

// GetGoalTaskStats returns completed and total task counts for a goal
func GetGoalTaskStats(goalID int) (completed int, total int, err error) {
	err = db.DB.QueryRow(`
		SELECT 
			SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed_count,
			COUNT(*) as total_count
		FROM tasks
		WHERE goal_id = ?
	`, goalID).Scan(&completed, &total)
	return
}

// DeleteTask deletes a task
func DeleteTask(taskID int) error {
	_, err := db.DB.Exec("DELETE FROM tasks WHERE id = ?", taskID)
	return err
}

// ClearCompletedTasks deletes all completed tasks
func ClearCompletedTasks() error {
	log.Println("ClearCompletedTasks: Executing DELETE query")
	result, err := db.DB.Exec("DELETE FROM tasks WHERE completed = 1")
	if err != nil {
		log.Printf("ClearCompletedTasks: Exec error: %v\n", err)
		return err
	}
	
	rowsAffected, err := result.RowsAffected()
	if err != nil {
		log.Printf("ClearCompletedTasks: RowsAffected error: %v\n", err)
		return err
	}
	
	log.Printf("ClearCompletedTasks: Successfully deleted %d completed tasks\n", rowsAffected)
	return nil
}
