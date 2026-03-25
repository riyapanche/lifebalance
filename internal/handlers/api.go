package handlers

import (
	"encoding/json"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"
)

// ============ JSON Request/Response Structs ============

type CreateGoalRequest struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	Priority    int    `json:"priority"`
}

type CreateSubGoalRequest struct {
	Title       string `json:"title"`
	Description string `json:"description"`
}

type CreateTaskRequest struct {
	Title      string  `json:"title"`
	GoalID     int     `json:"goalId"`
	Importance string  `json:"importance"`
	DueDate    *string `json:"dueDate"`
}

type UpdateGoalRequest struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	Priority    int    `json:"priority"`
}

type UpdateSubGoalRequest struct {
	Title       string `json:"title"`
	Description string `json:"description"`
}

type UpdateTaskRequest struct {
	Title      string  `json:"title"`
	Importance string  `json:"importance"`
	DueDate    *string `json:"dueDate"`
}

type ToggleTaskRequest struct {
	Completed bool `json:"completed"`
}

type APIResponse struct {
	Success bool        `json:"success"`
	Message string      `json:"message"`
	Data    interface{} `json:"data,omitempty"`
}

// ============ ROUTING ============

// SetupRoutes sets up all API and page routes
func SetupRoutes() {
	// API Routes
	// More specific routes must be registered before more general ones
	http.HandleFunc("/api/tasks/completed/clear", handleClearCompleted) // DELETE /api/tasks/completed/clear (must be before /api/tasks/)
	http.HandleFunc("/api/goals", handleGoals)
	http.HandleFunc("/api/goals/", handleGoalDetail)
	http.HandleFunc("/api/tasks", handleTasks)       // POST /api/tasks (create)
	http.HandleFunc("/api/tasks/", handleTaskDetail) // PUT/DELETE /api/tasks/{id}, POST /api/tasks/{id}/toggle, PATCH /api/tasks/{id}/complete
}

// ============ ROUTING DISPATCHER ============

func handleTasks(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	
	switch r.Method {
	case http.MethodPost:
		createTaskHandler(w, r)
	default:
		respondJSON(w, http.StatusMethodNotAllowed, APIResponse{Success: false, Message: "Method not allowed"})
	}
}

func handleGoals(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	
	switch r.Method {
	case http.MethodPost:
		createGoalHandler(w, r)
	default:
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
	}
}

func handleGoalDetail(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	
	parts := strings.Split(r.URL.Path, "/")
	if len(parts) < 4 {
		http.Error(w, "Invalid URL", http.StatusBadRequest)
		return
	}
	
	goalID, err := strconv.Atoi(parts[3])
	if err != nil {
		http.Error(w, "Invalid goal ID", http.StatusBadRequest)
		return
	}
	
	// Handle goal edit/delete
	switch r.Method {
	case http.MethodPut:
		updateGoalHandler(w, r, goalID)
	case http.MethodDelete:
		deleteGoalHandler(w, r, goalID)
	default:
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
	}
}

func handleSubGoalDetail(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	
	parts := strings.Split(r.URL.Path, "/")
	if len(parts) < 4 {
		http.Error(w, "Invalid URL", http.StatusBadRequest)
		return
	}
	
	subGoalID, err := strconv.Atoi(parts[3])
	if err != nil {
		http.Error(w, "Invalid sub-goal ID", http.StatusBadRequest)
		return
	}
	
	switch r.Method {
	case http.MethodPut:
		updateSubGoalHandler(w, r, subGoalID)
	case http.MethodDelete:
		deleteSubGoalHandler(w, r, subGoalID)
	default:
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
	}
}

func handleTaskDetail(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	
	parts := strings.Split(r.URL.Path, "/")
	if len(parts) < 4 {
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Invalid URL"})
		return
	}
	
	taskID, err := strconv.Atoi(parts[3])
	if err != nil {
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Invalid task ID"})
		return
	}
	
	switch r.Method {
	case http.MethodPost:
		if len(parts) > 4 && parts[4] == "toggle" {
			toggleTaskHandler(w, r, taskID)
		} else {
			createTaskHandler(w, r)
		}
	case http.MethodPut:
		updateTaskHandler(w, r, taskID)
	case http.MethodPatch:
		if len(parts) > 4 && parts[4] == "complete" {
			completeTaskHandler(w, r, taskID)
		} else {
			respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Invalid request"})
		}
	case http.MethodDelete:
		deleteTaskHandler(w, r, taskID)
	default:
		respondJSON(w, http.StatusMethodNotAllowed, APIResponse{Success: false, Message: "Method not allowed"})
	}
}

// ============ GOAL HANDLERS ============

func createGoalHandler(w http.ResponseWriter, r *http.Request) {
	var req CreateGoalRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Invalid request"})
		return
	}
	
	if req.Title == "" {
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Title is required"})
		return
	}
	
	goalID, err := CreateGoal(req.Title, req.Description, req.Priority)
	if err != nil {
		log.Printf("Error creating goal: %v\n", err)
		respondJSON(w, http.StatusInternalServerError, APIResponse{Success: false, Message: "Error creating goal"})
		return
	}
	
	respondJSON(w, http.StatusCreated, APIResponse{
		Success: true,
		Message: "Goal created successfully",
		Data:    map[string]int{"id": goalID},
	})
}

func updateGoalHandler(w http.ResponseWriter, r *http.Request, goalID int) {
	var req UpdateGoalRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Invalid request"})
		return
	}
	
	if req.Title == "" {
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Title is required"})
		return
	}
	
	if err := UpdateGoal(goalID, req.Title, req.Description, req.Priority); err != nil {
		log.Printf("Error updating goal: %v\n", err)
		respondJSON(w, http.StatusInternalServerError, APIResponse{Success: false, Message: "Error updating goal"})
		return
	}
	
	respondJSON(w, http.StatusOK, APIResponse{
		Success: true,
		Message: "Goal updated successfully",
	})
}

func deleteGoalHandler(w http.ResponseWriter, r *http.Request, goalID int) {
	defer func() {
		if rcv := recover(); rcv != nil {
			log.Printf("Panic in deleteGoalHandler: %v\n", rcv)
			respondJSON(w, http.StatusInternalServerError, APIResponse{Success: false, Message: "Error deleting goal"})
		}
	}()

	if err := DeleteGoal(goalID); err != nil {
		log.Printf("Error deleting goal %d: %v\n", goalID, err)
		respondJSON(w, http.StatusInternalServerError, APIResponse{Success: false, Message: "Error deleting goal: " + err.Error()})
		return
	}
	
	log.Printf("Goal %d deleted successfully", goalID)
	respondJSON(w, http.StatusOK, APIResponse{
		Success: true,
		Message: "Goal deleted successfully",
	})
}

// ============ SUB-GOAL HANDLERS ============

func createSubGoalHandler(w http.ResponseWriter, r *http.Request, goalID int) {
	var req CreateSubGoalRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Invalid request"})
		return
	}
	
	if req.Title == "" {
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Title is required"})
		return
	}
	
	subGoalID, err := CreateSubGoal(goalID, req.Title, req.Description)
	if err != nil {
		log.Printf("Error creating sub-goal: %v\n", err)
		respondJSON(w, http.StatusInternalServerError, APIResponse{Success: false, Message: "Error creating sub-goal"})
		return
	}
	
	respondJSON(w, http.StatusCreated, APIResponse{
		Success: true,
		Message: "Sub-goal created successfully",
		Data:    map[string]int{"id": subGoalID},
	})
}

func updateSubGoalHandler(w http.ResponseWriter, r *http.Request, subGoalID int) {
	var req UpdateSubGoalRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Invalid request"})
		return
	}
	
	if req.Title == "" {
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Title is required"})
		return
	}
	
	if err := UpdateSubGoal(subGoalID, req.Title, req.Description); err != nil {
		log.Printf("Error updating sub-goal: %v\n", err)
		respondJSON(w, http.StatusInternalServerError, APIResponse{Success: false, Message: "Error updating sub-goal"})
		return
	}
	
	respondJSON(w, http.StatusOK, APIResponse{
		Success: true,
		Message: "Sub-goal updated successfully",
	})
}

func deleteSubGoalHandler(w http.ResponseWriter, r *http.Request, subGoalID int) {
	if err := DeleteSubGoal(subGoalID); err != nil {
		log.Printf("Error deleting sub-goal: %v\n", err)
		respondJSON(w, http.StatusInternalServerError, APIResponse{Success: false, Message: "Error deleting sub-goal"})
		return
	}
	
	respondJSON(w, http.StatusOK, APIResponse{
		Success: true,
		Message: "Sub-goal deleted successfully",
	})
}

// ============ TASK HANDLERS ============

func createTaskHandler(w http.ResponseWriter, r *http.Request) {
	var req CreateTaskRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		log.Printf("Error decoding task request: %v", err)
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Invalid request"})
		return
	}
	
	// Log the entire request for debugging
	log.Printf("Create task request body: Title=%s, GoalID=%d, Importance=%s, DueDate=%v", req.Title, req.GoalID, req.Importance, req.DueDate)
	
	if req.Title == "" {
		log.Printf("Validation failed: Title is empty")
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Title is required"})
		return
	}
	
	if req.GoalID <= 0 {
		log.Printf("Validation failed: Invalid GoalID=%d", req.GoalID)
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Invalid goal ID"})
		return
	}
	
	if req.Importance == "" {
		req.Importance = "medium"
	}
	
	var dueDate *time.Time
	if req.DueDate != nil && *req.DueDate != "" {
		parsedDate, err := time.Parse("2006-01-02", *req.DueDate)
		if err == nil {
			dueDate = &parsedDate
		}
	}
	
	taskID, err := CreateTask(req.GoalID, req.Title, req.Importance, dueDate)
	if err != nil {
		log.Printf("Error creating task: %v\n", err)
		respondJSON(w, http.StatusInternalServerError, APIResponse{Success: false, Message: "Error creating task"})
		return
	}
	
	// Get updated goal progress
	completed, total, err := GetGoalTaskStats(req.GoalID)
	var progress float64
	if err == nil && total > 0 {
		progress = float64(completed) / float64(total) * 100
	}
	
	respondJSON(w, http.StatusCreated, APIResponse{
		Success: true,
		Message: "Task created successfully",
		Data: map[string]interface{}{
			"id": taskID,
			"goalProgress": progress,
		},
	})
}

func updateTaskHandler(w http.ResponseWriter, r *http.Request, taskID int) {
	var req UpdateTaskRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Invalid request"})
		return
	}
	
	if req.Title == "" {
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Title is required"})
		return
	}
	
	if req.Importance == "" {
		req.Importance = "medium"
	}
	
	var dueDate *time.Time
	if req.DueDate != nil && *req.DueDate != "" {
		parsedDate, err := time.Parse("2006-01-02", *req.DueDate)
		if err == nil {
			dueDate = &parsedDate
		}
	}
	
	if err := UpdateTask(taskID, req.Title, req.Importance, dueDate); err != nil {
		log.Printf("Error updating task: %v\n", err)
		respondJSON(w, http.StatusInternalServerError, APIResponse{Success: false, Message: "Error updating task"})
		return
	}
	
	respondJSON(w, http.StatusOK, APIResponse{
		Success: true,
		Message: "Task updated successfully",
	})
}

func toggleTaskHandler(w http.ResponseWriter, r *http.Request, taskID int) {
	var req ToggleTaskRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, APIResponse{Success: false, Message: "Invalid request"})
		return
	}
	
	if err := CompleteTask(taskID, req.Completed); err != nil {
		log.Printf("Error toggling task: %v\n", err)
		respondJSON(w, http.StatusInternalServerError, APIResponse{Success: false, Message: "Error toggling task"})
		return
	}
	
	respondJSON(w, http.StatusOK, APIResponse{
		Success: true,
		Message: "Task updated successfully",
	})
}

func completeTaskHandler(w http.ResponseWriter, r *http.Request, taskID int) {
	log.Printf("completeTaskHandler called for task %d\n", taskID)
	
	// Get current task state before toggle
	task, err := GetTaskByID(taskID)
	if err != nil {
		log.Printf("Error fetching task: %v\n", err)
		respondJSON(w, http.StatusInternalServerError, APIResponse{Success: false, Message: "Error fetching task"})
		return
	}
	
	// Toggle the task completed state
	newCompleted, err := ToggleTask(taskID)
	if err != nil {
		log.Printf("Error toggling task: %v\n", err)
		respondJSON(w, http.StatusInternalServerError, APIResponse{Success: false, Message: "Error toggling task"})
		return
	}
	
	log.Printf("Task %d toggled to completed=%v\n", taskID, newCompleted)
	
	// Get updated goal stats
	completed, total, err := GetGoalTaskStats(task.GoalID)
	if err != nil {
		log.Printf("Error getting goal stats: %v\n", err)
		completed = 0
		total = 1
	}
	
	var progress float64
	if total > 0 {
		progress = float64(completed) / float64(total) * 100
	}
	
	// Return response with necessary data for frontend
	responseData := map[string]interface{}{
		"completed": newCompleted,
		"taskID": taskID,
		"goalID": task.GoalID,
		"goalTitle": task.GoalTitle,
		"task": map[string]interface{}{
			"ID": task.ID,
			"Title": task.Title,
			"Importance": task.Importance,
			"GoalTitle": task.GoalTitle,
			"DueDate": task.DueDate,
		},
		"goalProgress": progress,
		"completedCount": completed,
		"totalCount": total,
	}
	
	respondJSON(w, http.StatusOK, APIResponse{
		Success: true,
		Message: "Task toggled successfully",
		Data: responseData,
	})
}

func deleteTaskHandler(w http.ResponseWriter, r *http.Request, taskID int) {
	if err := DeleteTask(taskID); err != nil {
		log.Printf("Error deleting task: %v\n", err)
		respondJSON(w, http.StatusInternalServerError, APIResponse{Success: false, Message: "Error deleting task"})
		return
	}
	
	respondJSON(w, http.StatusOK, APIResponse{
		Success: true,
		Message: "Task deleted successfully",
	})
}

func handleClearCompleted(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	log.Println("handleClearCompleted: Request received")
	log.Printf("handleClearCompleted: Method = %s\n", r.Method)
	
	if r.Method != http.MethodDelete {
		log.Println("handleClearCompleted: Method not DELETE")
		respondJSON(w, http.StatusMethodNotAllowed, APIResponse{Success: false, Message: "Method not allowed"})
		return
	}
	
	log.Println("handleClearCompleted: Calling ClearCompletedTasks")
	if err := ClearCompletedTasks(); err != nil {
		log.Printf("handleClearCompleted: Error clearing completed tasks: %v\n", err)
		respondJSON(w, http.StatusInternalServerError, APIResponse{Success: false, Message: "Error clearing completed tasks"})
		return
	}
	
	log.Println("handleClearCompleted: Successfully cleared completed tasks")
	respondJSON(w, http.StatusOK, APIResponse{
		Success: true,
		Message: "Completed tasks cleared successfully",
	})
}

// ============ HELPER FUNCTIONS ============

func respondJSON(w http.ResponseWriter, code int, payload interface{}) {
	response, err := json.Marshal(payload)
	if err != nil {
		w.WriteHeader(http.StatusInternalServerError)
		w.Write([]byte(`{"success":false,"message":"Internal server error"}`))
		return
	}
	w.WriteHeader(code)
	w.Write(response)
}
