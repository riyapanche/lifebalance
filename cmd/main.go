package main

import (
	"lifebalance/internal/db"
	"lifebalance/internal/handlers"
	"log"
	"net/http"
	"os"
)

func main() {
	// Initialize database
	dbPath := "lifebalance.db"
	if err := db.InitDB(dbPath); err != nil {
		log.Fatalf("Failed to initialize database: %v\n", err)
	}
	defer db.CloseDB()

	// Initialize templates
	if err := handlers.InitTemplates(); err != nil {
		log.Fatalf("Failed to initialize templates: %v\n", err)
	}

	// Set up routes
	handlers.SetupRoutes()
	http.HandleFunc("/", handlers.HomeHandler)
	
	// Serve static files
	fs := http.FileServer(http.Dir("static"))
	http.Handle("/static/", http.StripPrefix("/static/", fs))

	// Start server
	port := ":8080"
	log.Printf("Starting server on http://localhost:8080\n")
	if err := http.ListenAndServe(port, nil); err != nil {
		log.Fatalf("Server error: %v\n", err)
		os.Exit(1)
	}
}
