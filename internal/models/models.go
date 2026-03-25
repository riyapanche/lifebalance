package models

import "time"

// Goal represents a top-level life goal
type Goal struct {
	ID          int       `db:"id"`
	Title       string    `db:"title"`
	Description string    `db:"description"`
	Priority    int       `db:"priority"`     // 1-10 importance weight
	Importance  float64   `db:"importance"`   // Percentage importance
	Progress    float64   `db:"progress"`     // 0-100
	CreatedAt   time.Time `db:"created_at"`
	SubGoals    []SubGoal
}

// SubGoal represents a sub-goal under a Goal
type SubGoal struct {
	ID          int       `db:"id"`
	GoalID      int       `db:"goal_id"`
	Title       string    `db:"title"`
	Description string    `db:"description"`
	Progress    float64   `db:"progress"` // 0-100
	CreatedAt   time.Time `db:"created_at"`
	Tasks       []Task
}

// Task represents an actionable item
type Task struct {
	ID         int        `db:"id"`
	GoalID     int        `db:"goal_id"`
	Title      string     `db:"title"`
	Importance string     `db:"importance"`  // low, medium, high
	Completed  bool       `db:"completed"`
	DueDate    *time.Time `db:"due_date"`
	CreatedAt  time.Time  `db:"created_at"`
	GoalTitle  string     // Populated from JOIN with goals table
}

// FuzzyScore represents the calculated priority score for a task
type FuzzyScore struct {
	TaskID     int
	Score      float64
	Importance float64
	Urgency    float64
	Neglect    float64
}

