// ============ GLOBAL STATE ============
let allTasks = [];
let activeGoalFilter = null;

// ============ INITIALIZATION ============
document.addEventListener('DOMContentLoaded', function() {
    console.log('Page loaded, initializing...');
    
    // Store all tasks from the page
    loadAllTasks();
    
    // Render the SVG pie chart
    if (typeof goalData !== 'undefined' && goalData.length > 0) {
        renderPieChart();
    }
    
    console.log('Initialization complete. All tasks:', allTasks);
});

// Store all tasks from the DOM into allTasks array
function loadAllTasks() {
    const taskElements = document.querySelectorAll('.task-row');
    allTasks = [];
    
    taskElements.forEach(el => {
        const taskId = parseInt(el.getAttribute('data-task-id'));
        const goalId = parseInt(el.getAttribute('data-goal-id'));
        const title = el.querySelector('h4').textContent;
        const goalTitle = el.querySelector('p.text-sm')?.textContent?.replace('📌 ', '') || '';
        
        allTasks.push({
            id: taskId,
            goalId: goalId,
            goalName: goalTitle,
            title: title,
            element: el
        });
    });
    
    console.log('Loaded all tasks:', allTasks);
}

// ============ SVG PIE CHART RENDERING ============
function renderPieChart() {
    const svg = document.getElementById('pieChart');
    if (!svg) return;
    
    console.log('Rendering pie chart with data:', goalData);
    
    const width = 220;
    const height = 220;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = 70;
    
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.innerHTML = '';
    
    const colors = ['#7C3AED', '#A78BFA', '#C4B5FD', '#6D28D9', '#8B5CF6'];
    
    // Calculate total count
    const total = goalData.reduce((sum, item) => sum + item.count, 0);
    let currentAngle = -90; // Start at top
    
    // Draw slices
    goalData.forEach((item, index) => {
        const sliceAngle = (item.count / total) * 360;
        const endAngle = currentAngle + sliceAngle;
        
        const color = colors[index % colors.length];
        
        // Create slice path
        const path = createSlicePath(centerX, centerY, radius, currentAngle, endAngle);
        const pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        pathEl.setAttribute('d', path);
        pathEl.setAttribute('fill', color);
        pathEl.setAttribute('stroke', '#FFFFFF');
        pathEl.setAttribute('stroke-width', '2');
        pathEl.style.cursor = 'pointer';
        pathEl.onclick = () => filterTasksBySliceClick(item.name);
        
        svg.appendChild(pathEl);
        
        // Add label inside slice
        const labelAngle = (currentAngle + endAngle) / 2;
        const labelRadius = radius * 0.6;
        const labelX = centerX + labelRadius * Math.cos((labelAngle * Math.PI) / 180);
        const labelY = centerY + labelRadius * Math.sin((labelAngle * Math.PI) / 180);
        
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', labelX);
        text.setAttribute('y', labelY);
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('dominant-baseline', 'middle');
        text.setAttribute('fill', '#FFFFFF');
        text.setAttribute('font-size', '12');
        text.setAttribute('font-weight', 'bold');
        text.textContent = item.count;
        text.style.cursor = 'pointer';
        text.onclick = () => filterTasksBySliceClick(item.name);
        
        svg.appendChild(text);
        
        currentAngle = endAngle;
    });
    
    // Render legend
    renderChartLegend();
}

function createSlicePath(centerX, centerY, radius, startAngle, endAngle) {
    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;
    
    const x1 = centerX + radius * Math.cos(startRad);
    const y1 = centerY + radius * Math.sin(startRad);
    const x2 = centerX + radius * Math.cos(endRad);
    const y2 = centerY + radius * Math.sin(endRad);
    
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    
    return `M ${centerX} ${centerY} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

function renderChartLegend() {
    const legend = document.getElementById('chartLegend');
    if (!legend) return;
    
    legend.innerHTML = '';
    const colors = ['#7C3AED', '#A78BFA', '#C4B5FD', '#6D28D9', '#8B5CF6'];
    
    goalData.forEach((item, index) => {
        const color = colors[index % colors.length];
        const div = document.createElement('div');
        div.className = 'flex items-center gap-2 cursor-pointer hover:opacity-75';
        div.onclick = () => filterTasksBySliceClick(item.name);
        
        const colorBox = document.createElement('div');
        colorBox.style.width = '12px';
        colorBox.style.height = '12px';
        colorBox.style.backgroundColor = color;
        colorBox.style.borderRadius = '2px';
        
        const label = document.createElement('span');
        label.textContent = item.name;
        label.className = 'text-xs';
        label.style.color = '#1F1F1F';
        
        div.appendChild(colorBox);
        div.appendChild(label);
        legend.appendChild(div);
    });
}

// ============ TASK FILTERING ============
function filterTasksByGoalClick(goalItem, goalName) {
    console.log('Goal clicked:', goalName);
    
    // Toggle: if same goal is clicked, deselect it
    if (activeGoalFilter === goalName) {
        activeGoalFilter = null;
        console.log('Deselected filter, showing all tasks');
    } else {
        activeGoalFilter = goalName;
        console.log('Selected filter:', activeGoalFilter);
    }
    
    // Update goal item styling
    document.querySelectorAll('.goal-item').forEach(item => {
        if (item.getAttribute('data-goal-name') === goalName) {
            if (activeGoalFilter === goalName) {
                item.style.backgroundColor = '#7C3AED';
                item.querySelector('.font-medium').style.color = '#FFFFFF';
            } else {
                item.style.backgroundColor = '#F3E8FF';
                item.querySelector('.font-medium').style.color = '#1F1F1F';
            }
        } else {
            item.style.backgroundColor = '#F3E8FF';
            item.querySelector('.font-medium').style.color = '#1F1F1F';
        }
    });
    
    applyTaskFilter();
}

function filterTasksBySliceClick(goalName) {
    console.log('Pie slice clicked:', goalName);
    
    // Toggle: if same slice is clicked, deselect it
    if (activeGoalFilter === goalName) {
        activeGoalFilter = null;
        console.log('Deselected filter, showing all tasks');
    } else {
        activeGoalFilter = goalName;
        console.log('Selected filter:', activeGoalFilter);
    }
    
    // Update goal item styling in sidebar
    document.querySelectorAll('.goal-item').forEach(item => {
        if (item.getAttribute('data-goal-name') === goalName) {
            if (activeGoalFilter === goalName) {
                item.style.backgroundColor = '#7C3AED';
                item.querySelector('.font-medium').style.color = '#FFFFFF';
            } else {
                item.style.backgroundColor = '#F3E8FF';
                item.querySelector('.font-medium').style.color = '#1F1F1F';
            }
        } else {
            item.style.backgroundColor = '#F3E8FF';
            item.querySelector('.font-medium').style.color = '#1F1F1F';
        }
    });
    
    applyTaskFilter();
}

function applyTaskFilter() {
    const taskList = document.getElementById('taskList');
    if (!taskList) return;
    
    console.log('Applying filter:', activeGoalFilter);
    
    // Show/hide tasks based on filter
    const taskElements = taskList.querySelectorAll('.task-row');
    taskElements.forEach(el => {
        const goalName = el.querySelector('p.text-sm')?.textContent?.replace('📌 ', '') || '';
        
        if (activeGoalFilter === null) {
            el.style.display = '';
        } else if (goalName === activeGoalFilter) {
            el.style.display = '';
        } else {
            el.style.display = 'none';
        }
    });
}

// ============ TASK COMPLETION ============
function completeTask(id) {
    console.log(`Starting complete task request for task ${id}`);
    
    fetch(`/api/tasks/${id}/complete`, { method: 'PATCH' })
    .then(r => {
        console.log(`Response status: ${r.status}`);
        return r.json();
    })
    .then(data => {
        console.log('Complete task response:', data);
        
        if (data.success) {
            console.log(`Task ${id} completed successfully in database`);
            
            // Find task in allTasks and get its info
            const taskInfo = allTasks.find(t => t.id === id);
            if (!taskInfo) {
                console.log('Task not found in allTasks, reloading page');
                location.reload();
                return;
            }
            
            // Find the task element
            const taskRow = document.querySelector(`[data-task-id="${id}"]`);
            if (!taskRow) {
                console.log('Task element not found in DOM, reloading page');
                location.reload();
                return;
            }
            
            console.log('Moving task to completed section');
            
            // Get or create completed section
            let completedSection = document.getElementById('completedTasksSection');
            if (!completedSection) {
                console.log('No completed section exists, reloading page');
                location.reload();
                return;
            }
            
            // Style the task as completed
            taskRow.classList.add('opacity-75');
            const title = taskRow.querySelector('h4');
            if (title) {
                title.style.textDecoration = 'line-through';
                title.style.color = '#6B7280';
            }
            taskRow.style.backgroundColor = '#F9FAFB';
            taskRow.style.borderColor = '#E5E7EB';
            
            // Update checkbox
            const checkbox = taskRow.querySelector('input[type="checkbox"]');
            if (checkbox) {
                checkbox.checked = true;
                checkbox.onchange = function() { uncompleteTask(id); };
            }
            
            // Remove from active tasks
            const taskList = document.getElementById('taskList');
            if (taskList && taskRow.parentElement === taskList) {
                taskList.removeChild(taskRow);
                console.log('Removed from active task list');
            }
            
            // Add to completed tasks
            completedSection.appendChild(taskRow);
            console.log('Added to completed section');
            
            // Update completed count
            const completedHeader = document.querySelector('button[onclick*="toggleCompletedSection"]');
            if (completedHeader) {
                const countMatch = completedHeader.textContent.match(/\((\d+)\)/);
                if (countMatch) {
                    const newCount = parseInt(countMatch[1]) + 1;
                    completedHeader.textContent = `▼Completed (${newCount})`;
                    console.log(`Updated completed count to ${newCount}`);
                }
            }
            
            // Refresh chart
            console.log('Refreshing pie chart');
            renderPieChart();
        } else {
            alert('Error: ' + (data.message || 'Failed to complete task'));
        }
    })
    .catch(err => {
        console.error('Complete task error:', err);
        alert('Error: ' + err.message);
    });
}

function uncompleteTask(id) {
    console.log(`Starting uncomplete task request for task ${id}`);
    
    fetch(`/api/tasks/${id}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: false })
    })
    .then(r => {
        console.log(`Response status: ${r.status}`);
        return r.json();
    })
    .then(data => {
        console.log('Uncomplete task response:', data);
        
        if (data.success) {
            const taskRow = document.querySelector(`[data-task-id="${id}"]`);
            if (!taskRow) {
                console.log('Task element not found, reloading page');
                location.reload();
                return;
            }
            
            console.log('Moving task back to active section');
            
            // Remove strikethrough
            taskRow.classList.remove('opacity-75');
            const title = taskRow.querySelector('h4');
            if (title) {
                title.style.textDecoration = 'none';
                title.style.color = '#1F1F1F';
            }
            taskRow.style.backgroundColor = '#FFFFFF';
            taskRow.style.borderColor = '#E9D5FF';
            
            // Update checkbox
            const checkbox = taskRow.querySelector('input[type="checkbox"]');
            if (checkbox) {
                checkbox.checked = false;
                checkbox.onchange = function() { completeTask(id); };
            }
            
            // Get task list
            const taskList = document.getElementById('taskList');
            const completedSection = document.getElementById('completedTasksSection');
            
            // Remove from completed
            if (completedSection && taskRow.parentElement === completedSection) {
                completedSection.removeChild(taskRow);
                console.log('Removed from completed section');
            }
            
            // Add to active tasks
            if (taskList) {
                taskList.appendChild(taskRow);
                console.log('Added to active task list');
            }
            
            // Update completed count
            const completedHeader = document.querySelector('button[onclick*="toggleCompletedSection"]');
            if (completedHeader) {
                const countMatch = completedHeader.textContent.match(/\((\d+)\)/);
                if (countMatch) {
                    const newCount = Math.max(0, parseInt(countMatch[1]) - 1);
                    if (newCount > 0) {
                        completedHeader.textContent = `▼Completed (${newCount})`;
                    } else {
                        completedHeader.textContent = '▼Completed (0)';
                        completedSection.parentElement.style.display = 'none';
                    }
                    console.log(`Updated completed count to ${newCount}`);
                }
            }
            
            // Refresh chart
            console.log('Refreshing pie chart');
            renderPieChart();
        } else {
            alert('Error: ' + (data.message || 'Failed to uncomplete task'));
        }
    })
    .catch(err => {
        console.error('Uncomplete task error:', err);
        alert('Error: ' + err.message);
    });
}

// ============ MODAL MANAGEMENT ============
function openModal(modalId) {
    document.getElementById(modalId).classList.remove('hidden');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}


// ============ GOAL MANAGEMENT ============
function openAddGoalModal() {
    document.getElementById('addGoalForm').reset();
    openModal('addGoalModal');
}

function openEditGoalModal(id, title, description, priority) {
    document.getElementById('editGoalId').value = id;
    document.getElementById('editGoalTitle').value = title;
    document.getElementById('editGoalDesc').value = description;
    document.getElementById('editGoalPriority').value = priority;
    openModal('editGoalModal');
}

function submitGoal(event) {
    event.preventDefault();
    const form = event.target;
    const title = form.title.value;
    const description = form.description.value;
    const priority = parseInt(form.priority.value);

    fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, priority })
    })
    .then(r => r.json())
    .then(data => {
        if (data.success) {
            closeModal('addGoalModal');
            location.reload();
        } else {
            alert('Error: ' + (data.message || 'Failed to create goal'));
        }
    })
    .catch(err => alert('Error: ' + err.message));
}

function submitEditGoal(event) {
    event.preventDefault();
    const form = event.target;
    const id = form.goalId.value;
    const title = form.title.value;
    const description = form.description.value;
    const priority = parseInt(form.priority.value);

    fetch(`/api/goals/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, priority })
    })
    .then(r => r.json())
    .then(data => {
        if (data.success) {
            closeModal('editGoalModal');
            location.reload();
        } else {
            alert('Error: ' + (data.message || 'Failed to update goal'));
        }
    })
    .catch(err => alert('Error: ' + err.message));
}

function deleteGoalConfirm(id, title) {
    document.getElementById('confirmationMessage').innerText = `Are you sure you want to delete the goal "${title}"? This will also delete all associated tasks.`;
    document.getElementById('confirmDeleteBtn').onclick = function() {
        deleteGoal(id);
    };
    openModal('confirmationModal');
}

function deleteGoal(id) {
    console.log(`Deleting goal ${id}`);
    fetch(`/api/goals/${id}`, { method: 'DELETE' })
    .then(r => r.json())
    .then(data => {
        closeModal('confirmationModal');
        if (data.success) {
            console.log('Goal deleted successfully');
            location.reload();
        } else {
            alert('Error: ' + (data.message || 'Failed to delete goal'));
        }
    })
    .catch(err => {
        console.error('Delete goal error:', err);
        alert('Error: ' + err.message);
    });
}

// ============ TASK MANAGEMENT ============
function openAddTaskModal() {
    document.getElementById('addTaskForm').reset();
    document.getElementById('taskImportance').value = 'medium';
    openModal('addTaskModal');
}

function openEditTaskModal(id, title, importance, dueDate) {
    document.getElementById('editTaskId').value = id;
    document.getElementById('editTaskTitle').value = title;
    document.getElementById('editTaskImportance').value = importance;
    document.getElementById('editTaskDueDate').value = dueDate || '';
    openModal('editTaskModal');
}

function submitTask(event) {
    event.preventDefault();
    const form = event.target;
    const title = form.title.value.trim();
    const goalIdValue = form.goalId.value.trim();
    const goalId = goalIdValue ? parseInt(goalIdValue) : 0;
    const importance = form.importance.value;
    const dueDate = form.dueDate.value || null;

    if (!title) {
        alert('Please enter a task title');
        return;
    }

    if (!goalIdValue || goalId <= 0) {
        alert('Please select a goal or create a new one');
        return;
    }

    const taskData = { title, goalId, importance, dueDate };
    console.log('Submitting task:', JSON.stringify(taskData));

    fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskData)
    })
    .then(r => r.json())
    .then(data => {
        console.log('Task creation response:', data);
        if (data.success) {
            // Update goal progress if available
            if (data.data.goalProgress !== undefined) {
                const goalElement = document.querySelector(`[data-goal-id="${goalIdValue}"]`);
                if (goalElement) {
                    const progressElement = goalElement.querySelector(".text-xs");
                    if (progressElement) {
                        const newProgress = Math.round(data.data.goalProgress);
                        progressElement.textContent = newProgress + "% complete";
                    }
                }
            }
            closeModal('addTaskModal');
            location.reload();
        } else {
            alert('Error: ' + (data.message || 'Failed to create task'));
        }
    })
    .catch(err => {
        console.error('Task submission error:', err);
        alert('Error: ' + err.message);
    });
}

function submitEditTask(event) {
    event.preventDefault();
    const form = event.target;
    const id = form.taskId.value;
    const title = form.title.value;
    const importance = form.importance.value;
    const dueDate = form.dueDate.value || null;

    fetch(`/api/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, importance, dueDate })
    })
    .then(r => r.json())
    .then(data => {
        if (data.success) {
            closeModal('editTaskModal');
            location.reload();
        } else {
            alert('Error: ' + (data.message || 'Failed to update task'));
        }
    })
    .catch(err => alert('Error: ' + err.message));
}

function deleteTaskConfirm(id, title) {
    document.getElementById('confirmationMessage').innerText = `Are you sure you want to delete the task "${title}"?`;
    document.getElementById('confirmDeleteBtn').onclick = function() {
        deleteTask(id);
    };
    openModal('confirmationModal');
}

function deleteTask(id) {
    fetch(`/api/tasks/${id}`, { method: 'DELETE' })
    .then(r => r.json())
    .then(data => {
        closeModal('confirmationModal');
        if (data.success) {
            location.reload();
        } else {
            alert('Error: ' + (data.message || 'Failed to delete task'));
        }
    })
    .catch(err => alert('Error: ' + err.message));
}

function confirmDelete() {
    // This function is called by the confirmation dialog button
}

// ============ SIDEBAR AND COMPLETED TASKS ============
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('hidden');
}

function toggleCompletedSection() {
    const section = document.getElementById('completedTasksSection');
    const icon = document.getElementById('completedToggleIcon');
    
    if (section) {
        section.classList.toggle('hidden');
        if (section.classList.contains('hidden')) {
            icon.style.transform = 'rotate(90deg)';
        } else {
            icon.style.transform = 'rotate(-90deg)';
        }
    }
}

function clearCompletedConfirm() {
    console.log('Clear All button clicked');
    if (confirm('Are you sure you want to clear all completed tasks? This action cannot be undone.')) {
        console.log('Confirmation accepted, sending DELETE request');
        const completedSection = document.getElementById('completedTasksSection');
        const completedContainer = completedSection ? completedSection.parentElement.parentElement : null;
        
        fetch('/api/tasks/completed/clear', { method: 'DELETE' })
        .then(r => {
            console.log('Response status:', r.status);
            return r.json();
        })
        .then(data => {
            console.log('Response data:', data);
            if (data.success) {
                console.log('Success, removing completed tasks from UI');
                // Remove the completed tasks section from the DOM
                if (completedContainer) {
                    completedContainer.remove();
                }
                // Also reload page to ensure database is updated
                setTimeout(() => location.reload(), 500);
            } else {
                alert('Error: ' + (data.message || 'Failed to clear completed tasks'));
            }
        })
        .catch(err => {
            console.error('Fetch error:', err);
            alert('Error: ' + err.message);
        });
    } else {
        console.log('User cancelled the operation');
    }
}

// ============ GOAL CREATION FROM TASK MODAL ============
function handleGoalChange() {
    const goalSelect = document.getElementById('taskGoal');
    const createGoalSection = document.getElementById('createGoalSection');
    
    if (goalSelect.value === '__create_new__') {
        createGoalSection.classList.remove('hidden');
        document.getElementById('newGoalTitle').focus();
    } else {
        createGoalSection.classList.add('hidden');
    }
}

function createGoalFromTaskModal() {
    const goalTitle = document.getElementById('newGoalTitle').value.trim();
    
    if (!goalTitle) {
        alert('Please enter a goal title');
        return;
    }
    
    fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            title: goalTitle, 
            description: '', 
            priority: 5 
        })
    })
    .then(r => r.json())
    .then(data => {
        if (data.success) {
            const newGoalId = data.data.id;
            const goalSelect = document.getElementById('taskGoal');
            const newOption = document.createElement('option');
            newOption.value = newGoalId;
            newOption.textContent = goalTitle;
            
            const createNewOption = goalSelect.querySelector('option[value="__create_new__"]');
            goalSelect.insertBefore(newOption, createNewOption);
            goalSelect.value = newGoalId;
            
            document.getElementById('createGoalSection').classList.add('hidden');
            document.getElementById('newGoalTitle').value = '';
        } else {
            alert('Error: ' + (data.message || 'Failed to create goal'));
        }
    })
    .catch(err => alert('Error: ' + err.message));
}

function cancelCreateGoal() {
    document.getElementById('taskGoal').value = '';
    document.getElementById('createGoalSection').classList.add('hidden');
    document.getElementById('newGoalTitle').value = '';
}

function openEditGoalModal(id, title, description, priority) {
    document.getElementById('editGoalId').value = id;
    document.getElementById('editGoalTitle').value = title;
    document.getElementById('editGoalDesc').value = description;
    document.getElementById('editGoalPriority').value = priority;
    openModal('editGoalModal');
}

function submitGoal(event) {
    event.preventDefault();
    const form = event.target;
    const title = form.title.value;
    const description = form.description.value;
    const priority = parseInt(form.priority.value);

    fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, priority })
    })
    .then(r => r.json())
    .then(data => {
        if (data.success) {
            closeModal('addGoalModal');
            location.reload();
        } else {
            alert('Error: ' + (data.message || 'Failed to create goal'));
        }
    })
    .catch(err => alert('Error: ' + err.message));
}

function submitEditGoal(event) {
    event.preventDefault();
    const form = event.target;
    const id = form.goalId.value;
    const title = form.title.value;
    const description = form.description.value;
    const priority = parseInt(form.priority.value);

    fetch(`/api/goals/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, priority })
    })
    .then(r => r.json())
    .then(data => {
        if (data.success) {
            closeModal('editGoalModal');
            location.reload();
        } else {
            alert('Error: ' + (data.message || 'Failed to update goal'));
        }
    })
    .catch(err => alert('Error: ' + err.message));
}

function deleteGoalConfirm(id, title) {
    document.getElementById('confirmationMessage').innerText = `Are you sure you want to delete the goal "${title}"? This will also delete all associated sub-goals and tasks.`;
    document.getElementById('confirmDeleteBtn').onclick = function() {
        deleteGoal(id);
    };
    openModal('confirmationModal');
}

function deleteGoal(id) {
    console.log(`Deleting goal ${id}`);
    fetch(`/api/goals/${id}`, { method: 'DELETE' })
    .then(r => r.json())
    .then(data => {
        closeModal('confirmationModal');
        if (data.success) {
            console.log('Goal deleted successfully');
            
            // Remove goal from sidebar
            const goalElement = document.querySelector(`[data-goal-id="${id}"]`);
            if (goalElement) {
                goalElement.remove();
                console.log('Goal removed from DOM');
            }
            
            // Remove associated tasks from task list
            const taskElements = document.querySelectorAll(`.task-row[data-goal-id="${id}"]`);
            taskElements.forEach(task => {
                task.remove();
            });
            console.log(`Removed ${taskElements.length} tasks from UI`);
            
            // Refresh chart
            const canvas = document.getElementById('balanceChart');
            if (canvas && canvas.chart) {
                canvas.chart.destroy();
            }
            initChart();
            
            // Show success message
            alert('Goal and all its tasks deleted successfully');
        } else {
            alert('Error: ' + (data.message || 'Failed to delete goal'));
        }
    })
    .catch(err => {
        console.error('Delete goal error:', err);
        alert('Error: ' + err.message);
    });
}

// Goal Creation from Task Modal
function handleGoalChange() {
    const goalSelect = document.getElementById('taskGoal');
    const createGoalSection = document.getElementById('createGoalSection');
    
    if (goalSelect.value === '__create_new__') {
        createGoalSection.classList.remove('hidden');
        document.getElementById('newGoalTitle').focus();
    } else {
        createGoalSection.classList.add('hidden');
    }
}

function createGoalFromTaskModal() {
    const goalTitle = document.getElementById('newGoalTitle').value.trim();
    
    if (!goalTitle) {
        alert('Please enter a goal title');
        return;
    }
    
    fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            title: goalTitle, 
            description: '', 
            priority: 5 
        })
    })
    .then(r => r.json())
    .then(data => {
        if (data.success) {
            // Get the new goal ID from the response
            const newGoalId = data.data.id;
            
            // Update the select dropdown to include the new goal
            const goalSelect = document.getElementById('taskGoal');
            const newOption = document.createElement('option');
            newOption.value = newGoalId;
            newOption.textContent = goalTitle;
            
            // Insert before the "Create new goal" option
            const createNewOption = goalSelect.querySelector('option[value="__create_new__"]');
            goalSelect.insertBefore(newOption, createNewOption);
            
            // Select the new goal
            goalSelect.value = newGoalId;
            
            // Hide the creation section and clear input
            document.getElementById('createGoalSection').classList.add('hidden');
            document.getElementById('newGoalTitle').value = '';
        } else {
            alert('Error: ' + (data.message || 'Failed to create goal'));
        }
    })
    .catch(err => alert('Error: ' + err.message));
}

function cancelCreateGoal() {
    document.getElementById('taskGoal').value = '';
    document.getElementById('createGoalSection').classList.add('hidden');
    document.getElementById('newGoalTitle').value = '';
}

// Task Management
function openAddTaskModal() {
    document.getElementById('addTaskForm').reset();
    document.getElementById('taskImportance').value = 'medium';
    openModal('addTaskModal');
}

function openEditTaskModal(id, title, importance, dueDate) {
    document.getElementById('editTaskId').value = id;
    document.getElementById('editTaskTitle').value = title;
    document.getElementById('editTaskImportance').value = importance;
    document.getElementById('editTaskDueDate').value = dueDate || '';
    openModal('editTaskModal');
}

function submitTask(event) {
    event.preventDefault();
    const form = event.target;
    const title = form.title.value.trim();
    const goalIdValue = form.goalId.value.trim();
    const goalId = goalIdValue ? parseInt(goalIdValue) : 0;
    const importance = form.importance.value;
    const dueDate = form.dueDate.value || null;

    // Frontend validation
    if (!title) {
        alert('Please enter a task title');
        return;
    }

    if (!goalIdValue || goalId <= 0) {
        alert('Please select a goal or create a new one');
        return;
    }

    const taskData = { title, goalId, importance, dueDate };
    console.log('Submitting task:', JSON.stringify(taskData));

    fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskData)
    })
    .then(r => r.json())
    .then(data => {
        console.log('Task creation response:', data);
        if (data.success) {
            closeModal('addTaskModal');
            location.reload();
        } else {
            alert('Error: ' + (data.message || 'Failed to create task'));
        }
    })
    .catch(err => {
        console.error('Task submission error:', err);
        alert('Error: ' + err.message);
    });
}

function submitEditTask(event) {
    event.preventDefault();
    const form = event.target;
    const id = form.taskId.value;
    const title = form.title.value;
    const importance = form.importance.value;
    const dueDate = form.dueDate.value || null;

    fetch(`/api/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, importance, dueDate })
    })
    .then(r => r.json())
    .then(data => {
        if (data.success) {
            closeModal('editTaskModal');
            location.reload();
        } else {
            alert('Error: ' + (data.message || 'Failed to update task'));
        }
    })
    .catch(err => alert('Error: ' + err.message));
}

function completeTask(id) {
    console.log(`Completing task ${id}`);
    fetch(`/api/tasks/${id}/complete`, { method: 'PATCH' })
    .then(r => r.json())
    .then(data => {
        console.log('Complete task response:', data);
        if (data.success) {
            // Get the task element
            const taskRow = document.querySelector(`[data-task-id="${id}"]`);
            if (!taskRow) {
                console.log('Task row not found, reloading page');
                location.reload();
                return;
            }

            // Move to completed section
            const taskList = document.getElementById('taskList');
            const completedSection = document.getElementById('completedTasksSection');
            
            if (!completedSection) {
                // No completed section exists yet, reload
                location.reload();
                return;
            }
            
            // Style the task as completed
            taskRow.classList.add('opacity-75');
            const title = taskRow.querySelector('h4');
            if (title) {
                title.style.textDecoration = 'line-through';
                title.style.color = '#6B7280';
            }
            taskRow.style.backgroundColor = '#F9FAFB';
            taskRow.style.borderColor = '#E5E7EB';
            
            // Remove from active tasks, add to completed
            if (taskList) {
                taskList.removeChild(taskRow);
            }
            completedSection.appendChild(taskRow);
            
            // Update checkbox
            const checkbox = taskRow.querySelector('input[type="checkbox"]');
            if (checkbox) {
                checkbox.checked = true;
                checkbox.onchange = function() { uncompleteTask(id); };
            }
            
            // Update completed count in header
            const completedHeader = document.querySelector('button[onclick*="toggleCompletedSection"]');
            if (completedHeader) {
                const countMatch = completedHeader.textContent.match(/\((\d+)\)/);
                if (countMatch) {
                    const newCount = parseInt(countMatch[1]) + 1;
                    completedHeader.textContent = `▼Completed (${newCount})`;
                }
            }
            
            // Refresh chart
            refreshChartAndGoals();
        } else {
            alert('Error: ' + (data.message || 'Failed to complete task'));
        }
    })
    .catch(err => {
        console.error('Complete task error:', err);
        alert('Error: ' + err.message);
    });
}

function uncompleteTask(id) {
    console.log(`Uncompleting task ${id}`);
    fetch(`/api/tasks/${id}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: false })
    })
    .then(r => r.json())
    .then(data => {
        console.log('Uncomplete task response:', data);
        if (data.success) {
            const taskRow = document.querySelector(`[data-task-id="${id}"]`);
            if (!taskRow) {
                console.log('Task row not found, reloading page');
                location.reload();
                return;
            }

            // Move back to active tasks
            const taskList = document.getElementById('taskList');
            const completedSection = document.getElementById('completedTasksSection');
            
            if (!taskList) {
                location.reload();
                return;
            }
            
            // Remove strikethrough and change styling
            taskRow.classList.remove('opacity-75');
            const title = taskRow.querySelector('h4');
            if (title) {
                title.style.textDecoration = 'none';
                title.style.color = '#1F1F1F';
            }
            taskRow.style.backgroundColor = '#FFFFFF';
            taskRow.style.borderColor = '#E9D5FF';
            
            // Remove from completed, add to active
            if (completedSection) {
                completedSection.removeChild(taskRow);
            }
            taskList.appendChild(taskRow);
            
            // Update checkbox
            const checkbox = taskRow.querySelector('input[type="checkbox"]');
            if (checkbox) {
                checkbox.checked = false;
                checkbox.onchange = function() { completeTask(id); };
            }
            
            // Update completed count
            const completedHeader = document.querySelector('button[onclick*="toggleCompletedSection"]');
            if (completedHeader) {
                const countMatch = completedHeader.textContent.match(/\((\d+)\)/);
                if (countMatch) {
                    const newCount = Math.max(0, parseInt(countMatch[1]) - 1);
                    if (newCount > 0) {
                        completedHeader.textContent = `▼Completed (${newCount})`;
                    } else {
                        // Hide completed section if no tasks
                        const completedDiv = completedSection?.parentElement;
                        if (completedDiv) {
                            completedDiv.style.display = 'none';
                        }
                    }
                }
            }
            
            // Refresh chart
            refreshChartAndGoals();
        } else {
            alert('Error: ' + (data.message || 'Failed to uncomplete task'));
        }
    })
    .catch(err => {
        console.error('Uncomplete task error:', err);
        alert('Error: ' + err.message);
    });
}

// Refresh pie chart and goal completion percentages
function refreshChartAndGoals() {
    // Destroy old chart if it exists
    const canvas = document.getElementById('balanceChart');
    if (canvas && canvas.chart) {
        canvas.chart.destroy();
    }
    
    // Reinitialize chart with new data
    initChart();
    
    // Update goal progress in sidebar
    document.querySelectorAll('[data-goal-id]').forEach((goalEl) => {
        const goalId = goalEl.getAttribute('data-goal-id');
        const goalTasks = document.querySelectorAll(`.task-row[data-goal-id="${goalId}"]`);
        const totalTasks = goalTasks.length;
        const completedGoalTasks = Array.from(goalTasks).filter(t => t.classList.contains('opacity-75')).length;
        
        if (totalTasks > 0) {
            const progressPercent = Math.round((completedGoalTasks / totalTasks) * 100);
            const progressEl = goalEl.querySelector('p.inline-block');
            if (progressEl) {
                progressEl.textContent = `${progressPercent}% complete`;
            }
        }
    });
}

function deleteTaskConfirm(id, title) {
    document.getElementById('confirmationMessage').innerText = `Are you sure you want to delete the task "${title}"?`;
    document.getElementById('confirmDeleteBtn').onclick = function() {
        deleteTask(id);
    };
    openModal('confirmationModal');
}

function deleteTask(id) {
    fetch(`/api/tasks/${id}`, { method: 'DELETE' })
    .then(r => r.json())
    .then(data => {
        closeModal('confirmationModal');
        if (data.success) {
            location.reload();
        } else {
            alert('Error: ' + (data.message || 'Failed to delete task'));
        }
    })
    .catch(err => alert('Error: ' + err.message));
}

function confirmDelete() {
    // This function is called by the confirmation dialog button
}

// Sidebar Toggle for Mobile
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('hidden');
}

// Color mapping for goals
let goalColorMap = {};

// Initialize color map for goal cards and chart
function initColorMap() {
    const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#6366F1'];
    const goalCards = document.querySelectorAll('.bg-gradient-to-r');
    
    let colorIndex = 0;
    document.querySelectorAll('.goal-item').forEach((goal) => {
        const goalId = goal.getAttribute('data-goal-id');
        if (goalId) {
            goalColorMap[goalId] = colors[colorIndex % colors.length];
            colorIndex++;
        }
    });
}

// Initialize Chart if there are multiple goals
function initChart() {
    const svg = document.getElementById('pieChart');
    if (!svg) {
        console.log('SVG element not found');
        return;
    }

    // Get chart data from global variable (embedded in template)
    if (typeof chartData === 'undefined' || !Array.isArray(chartData)) {
        console.log('chartData is not defined or not an array:', typeof chartData, chartData);
        return;
    }

    // Filter out any items with 0 count
    const validData = chartData.filter(item => item && item.count && item.count > 0);
    
    console.log('Drawing pie chart with data:', validData);

    // Show the chart container
    const chartContainer = svg.parentElement.parentElement;
    if (chartContainer) {
        chartContainer.style.display = 'block';
    }

    // Clear SVG
    while (svg.firstChild) {
        svg.removeChild(svg.firstChild);
    }

    const size = 220;
    const radius = size / 2 - 10;
    const centerX = size / 2;
    const centerY = size / 2;

    if (validData.length === 0) {
        // No data - show blank white circle with "No Tasks" message
        console.log('No valid chart data - showing blank circle');
        
        // Draw blank white circle
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', centerX);
        circle.setAttribute('cy', centerY);
        circle.setAttribute('r', radius);
        circle.setAttribute('fill', '#FFFFFF');
        circle.setAttribute('stroke', '#D8D0E8');
        circle.setAttribute('stroke-width', '2');
        svg.appendChild(circle);
        
        // Add "No Tasks" text in the center
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', centerX);
        text.setAttribute('y', centerY + 5);
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('dominant-baseline', 'middle');
        text.setAttribute('font-size', '14');
        text.setAttribute('font-weight', 'bold');
        text.setAttribute('fill', '#A0A0A0');
        text.textContent = 'No Tasks';
        svg.appendChild(text);
        
        // Clear legend
        const legend = document.getElementById('chartLegend');
        if (legend) {
            legend.innerHTML = '';
        }
        
        console.log('Blank chart rendered');
        return;
    }

    // Calculate total
    const total = validData.reduce((sum, d) => sum + (d.count || 0), 0);
    if (total === 0) {
        console.log('Total count is 0 - showing blank circle');
        
        // Draw blank white circle
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', centerX);
        circle.setAttribute('cy', centerY);
        circle.setAttribute('r', radius);
        circle.setAttribute('fill', '#FFFFFF');
        circle.setAttribute('stroke', '#D8D0E8');
        circle.setAttribute('stroke-width', '2');
        svg.appendChild(circle);
        
        // Add text
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', centerX);
        text.setAttribute('y', centerY + 5);
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('dominant-baseline', 'middle');
        text.setAttribute('font-size', '14');
        text.setAttribute('font-weight', 'bold');
        text.setAttribute('fill', '#A0A0A0');
        text.textContent = 'No Tasks';
        svg.appendChild(text);
        
        // Clear legend
        const legend = document.getElementById('chartLegend');
        if (legend) {
            legend.innerHTML = '';
        }
        
        return;
    }

    console.log('Chart total tasks:', total);

    // Draw pie slices
    let currentAngle = -Math.PI / 2; // Start from top

    validData.forEach((item, index) => {
        const sliceAngle = (item.count / total) * 2 * Math.PI;
        const endAngle = currentAngle + sliceAngle;

        // For a full circle (single item taking 100%), use a special approach
        let pathData;
        if (validData.length === 1 && sliceAngle >= 2 * Math.PI - 0.01) {
            // Draw a full circle using two semicircles
            const midAngle = currentAngle + Math.PI;
            const x1 = centerX + radius * Math.cos(currentAngle);
            const y1 = centerY + radius * Math.sin(currentAngle);
            const xMid = centerX + radius * Math.cos(midAngle);
            const yMid = centerY + radius * Math.sin(midAngle);
            pathData = `M ${centerX} ${centerY} L ${x1} ${y1} A ${radius} ${radius} 0 1 1 ${xMid} ${yMid} A ${radius} ${radius} 0 1 1 ${x1} ${y1} Z`;
        } else {
            // Calculate start and end points for normal slice
            const x1 = centerX + radius * Math.cos(currentAngle);
            const y1 = centerY + radius * Math.sin(currentAngle);
            const x2 = centerX + radius * Math.cos(endAngle);
            const y2 = centerY + radius * Math.sin(endAngle);
            const largeArc = sliceAngle > Math.PI ? 1 : 0;
            pathData = `M ${centerX} ${centerY} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
        }

        // Create path for pie slice
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pathData);
        path.setAttribute('fill', item.color || '#7C3AED');
        path.setAttribute('stroke', '#FFFFFF');
        path.setAttribute('stroke-width', '2');
        path.style.cursor = 'pointer';
        
        // Add hover effect
        path.addEventListener('mouseenter', () => {
            path.setAttribute('opacity', '0.8');
        });
        path.addEventListener('mouseleave', () => {
            path.setAttribute('opacity', '1');
        });

        svg.appendChild(path);

        currentAngle = endAngle;
    });

    // Create legend
    const legend = document.getElementById('chartLegend');
    if (legend) {
        legend.innerHTML = '';
        validData.forEach(item => {
            const legendItem = document.createElement('div');
            legendItem.className = 'flex items-center gap-2 text-xs';
            legendItem.style.color = '#1F1F1F';
            
            const colorBox = document.createElement('div');
            colorBox.style.width = '12px';
            colorBox.style.height = '12px';
            colorBox.style.backgroundColor = item.color || '#7C3AED';
            colorBox.style.borderRadius = '2px';
            colorBox.style.flexShrink = '0';
            
            const label = document.createElement('span');
            label.textContent = `${item.name} (${item.count})`;
            
            legendItem.appendChild(colorBox);
            legendItem.appendChild(label);
            legend.appendChild(legendItem);
        });
    }

    console.log('Chart rendered successfully');
}

// Track currently selected goal for filtering
let currentSelectedGoalId = null;

// Filter tasks by goal - toggleable with highlight
function filterTasksByGoal(goalId) {
    const taskRows = document.querySelectorAll('.task-row');
    const goalItems = document.querySelectorAll('.goal-item');
    
    // If clicking the same goal, deselect it
    if (currentSelectedGoalId === goalId) {
        currentSelectedGoalId = null;
        // Show all tasks
        taskRows.forEach(row => row.style.display = '');
        // Remove highlight from all goals
        goalItems.forEach(item => {
            item.style.backgroundColor = '#F3E8FF';
            item.style.color = '#1F1F1F';
        });
        return;
    }
    
    // Select a new goal
    currentSelectedGoalId = goalId;
    
    // Filter tasks for selected goal
    taskRows.forEach(row => {
        if (parseInt(row.getAttribute('data-goal-id')) === goalId) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
    
    // Update goal styling
    goalItems.forEach(item => {
        const itemGoalId = parseInt(item.getAttribute('data-goal-id'));
        if (itemGoalId === goalId) {
            item.style.backgroundColor = '#7C3AED';
            item.style.color = '#FFFFFF';
        } else {
            item.style.backgroundColor = '#F3E8FF';
            item.style.color = '#1F1F1F';
        }
    });
}
