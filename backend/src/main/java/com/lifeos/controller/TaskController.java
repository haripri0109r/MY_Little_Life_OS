package com.lifeos.controller;

import com.lifeos.dto.TaskDto;
import com.lifeos.dto.TaskRequest;
import com.lifeos.dto.TaskStatusRequest;
import com.lifeos.service.TaskService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/tasks")
@RequiredArgsConstructor
public class TaskController {

    private final TaskService taskService;

    @GetMapping
    public ResponseEntity<List<TaskDto>> getTasks(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate plannedDate,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String status
    ) {
        return ResponseEntity.ok(taskService.getTasks(plannedDate, categoryId, status));
    }

    @GetMapping("/{id}")
    public ResponseEntity<TaskDto> getTaskById(@PathVariable String id) {
        return ResponseEntity.ok(taskService.getTaskById(id));
    }

    @PostMapping
    public ResponseEntity<TaskDto> createTask(@Valid @RequestBody TaskRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taskService.createTask(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TaskDto> updateTask(
            @PathVariable String id,
            @Valid @RequestBody TaskRequest request
    ) {
        return ResponseEntity.ok(taskService.updateTask(id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<TaskDto> updateTaskStatus(
            @PathVariable String id,
            @Valid @RequestBody TaskStatusRequest request
    ) {
        return ResponseEntity.ok(taskService.updateTaskStatus(id, request.status()));
    }

    @PatchMapping("/{id}/complete")
    public ResponseEntity<TaskDto> markCompleted(@PathVariable String id) {
        return ResponseEntity.ok(taskService.markCompleted(id));
    }

    @PatchMapping("/{taskId}/subtasks/{subtaskId}/toggle")
    public ResponseEntity<TaskDto> toggleSubtask(
            @PathVariable String taskId,
            @PathVariable String subtaskId
    ) {
        return ResponseEntity.ok(taskService.toggleSubtask(taskId, subtaskId));
    }

    @PutMapping("/reorder")
    public ResponseEntity<Void> reorderTasks(@RequestBody Map<String, List<String>> body) {
        taskService.reorderTasks(body.get("orderedIds"));
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTask(@PathVariable String id) {
        taskService.deleteTask(id);
        return ResponseEntity.noContent().build();
    }
}
