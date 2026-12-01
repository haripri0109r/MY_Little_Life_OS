package com.lifeos.service;

import com.lifeos.dto.SubtaskDto;
import com.lifeos.dto.TaskDto;
import com.lifeos.dto.TaskRequest;
import com.lifeos.entity.Category;
import com.lifeos.entity.Subtask;
import com.lifeos.entity.Task;
import com.lifeos.exception.BadRequestException;
import com.lifeos.exception.ResourceNotFoundException;
import com.lifeos.repository.CategoryRepository;
import com.lifeos.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TaskService {

    private static final Set<String> VALID_PRIORITIES = Set.of("high", "medium", "low");
    private static final Set<String> VALID_STATUSES = Set.of("not_started", "in_progress", "completed");
    private static final Set<String> VALID_RECURRENCES = Set.of("none", "daily", "weekdays", "weekly", "monthly");

    private final TaskRepository taskRepository;
    private final CategoryRepository categoryRepository;

    @Transactional(readOnly = true)
    public List<TaskDto> getTasks(LocalDate plannedDate, String categoryId, String status) {
        String normalizedCategory = (categoryId != null && !categoryId.isBlank() && !"all".equalsIgnoreCase(categoryId))
                ? categoryId
                : null;
        String normalizedStatus = (status != null && !status.isBlank() && !"all".equalsIgnoreCase(status))
                ? status.toLowerCase()
                : null;

        return taskRepository.findFiltered(plannedDate, normalizedCategory, normalizedStatus)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public TaskDto getTaskById(String id) {
        Task task = taskRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found: " + id));
        return toDto(task);
    }

    @Transactional
    public TaskDto createTask(TaskRequest request) {
        Category category = resolveCategory(request.categoryId());
        String priority = normalizeOption(request.priority(), VALID_PRIORITIES, "medium", "priority");
        String status = normalizeOption(request.status(), VALID_STATUSES, "not_started", "status");
        String recurrence = normalizeOption(request.recurrence(), VALID_RECURRENCES, "none", "recurrence");

        boolean isBig3 = Boolean.TRUE.equals(request.isBig3());
        if (isBig3 && request.plannedDate() != null) {
            long existingBig3 = taskRepository.countByPlannedDateAndIsBig3True(request.plannedDate());
            if (existingBig3 >= 3) {
                throw new BadRequestException("big3_limit: Maximum of 3 Big 3 tasks allowed per day");
            }
        }

        int nextOrder = request.sortOrder() != null
                ? request.sortOrder()
                : taskRepository.findMaxSortOrder() + 1;

        Task task = Task.builder()
                .id(generateId("t"))
                .title(request.title().trim())
                .category(category)
                .activity(nullToEmpty(request.activity()))
                .priority(priority)
                .status(status)
                .plannedDate(request.plannedDate())
                .startTime(nullToEmpty(request.startTime()))
                .duration(request.duration())
                .deadline(request.deadline())
                .notes(nullToEmpty(request.notes()))
                .lowEnergyText(nullToEmpty(request.lowEnergyText()))
                .isBig3(isBig3)
                .recurrence(recurrence)
                .leaveGoalId(nullToEmpty(request.leaveGoalId()))
                .sortOrder(nextOrder)
                .completedAt("completed".equals(status) ? LocalDate.now() : null)
                .build();

        applySubtasks(task, request.subtasks());
        return toDto(taskRepository.save(task));
    }

    @Transactional
    public TaskDto updateTask(String id, TaskRequest request) {
        Task existing = taskRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found: " + id));

        boolean wasCompleted = "completed".equals(existing.getStatus());
        LocalDate targetDate = request.plannedDate() != null ? request.plannedDate() : existing.getPlannedDate();
        boolean nextBig3 = request.isBig3() != null ? request.isBig3() : existing.isBig3();

        if (nextBig3 && targetDate != null) {
            long otherBig3 = taskRepository.countByPlannedDateAndIsBig3TrueAndIdNot(targetDate, id);
            if (otherBig3 >= 3) {
                throw new BadRequestException("big3_limit: Maximum of 3 Big 3 tasks allowed per day");
            }
        }

        if (request.categoryId() != null && !request.categoryId().isBlank()) {
            existing.setCategory(resolveCategory(request.categoryId()));
        }
        if (request.title() != null && !request.title().isBlank()) {
            existing.setTitle(request.title().trim());
        }
        if (request.activity() != null) existing.setActivity(request.activity());
        if (request.priority() != null) {
            existing.setPriority(normalizeOption(request.priority(), VALID_PRIORITIES, existing.getPriority(), "priority"));
        }
        if (request.status() != null) {
            existing.setStatus(normalizeOption(request.status(), VALID_STATUSES, existing.getStatus(), "status"));
        }
        existing.setPlannedDate(request.plannedDate());
        if (request.startTime() != null) existing.setStartTime(request.startTime());
        existing.setDuration(request.duration());
        existing.setDeadline(request.deadline());
        if (request.notes() != null) existing.setNotes(request.notes());
        if (request.lowEnergyText() != null) existing.setLowEnergyText(request.lowEnergyText());
        existing.setBig3(nextBig3);
        if (request.recurrence() != null) {
            existing.setRecurrence(normalizeOption(request.recurrence(), VALID_RECURRENCES, existing.getRecurrence(), "recurrence"));
        }
        if (request.leaveGoalId() != null) existing.setLeaveGoalId(request.leaveGoalId());
        if (request.sortOrder() != null) existing.setSortOrder(request.sortOrder());

        if (request.subtasks() != null) {
            applySubtasks(existing, request.subtasks());
        }

        handleCompletionTransition(existing, wasCompleted);
        return toDto(taskRepository.save(existing));
    }

    @Transactional
    public TaskDto updateTaskStatus(String id, String statusRaw) {
        Task existing = taskRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found: " + id));
        boolean wasCompleted = "completed".equals(existing.getStatus());
        String nextStatus = normalizeOption(statusRaw, VALID_STATUSES, existing.getStatus(), "status");
        existing.setStatus(nextStatus);
        handleCompletionTransition(existing, wasCompleted);
        return toDto(taskRepository.save(existing));
    }

    @Transactional
    public TaskDto markCompleted(String id) {
        return updateTaskStatus(id, "completed");
    }

    @Transactional
    public TaskDto toggleSubtask(String taskId, String subtaskId) {
        Task task = taskRepository.findWithDetailsById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found: " + taskId));
        Subtask subtask = task.getSubtasks().stream()
                .filter(st -> st.getId().equals(subtaskId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Subtask not found: " + subtaskId));
        subtask.setDone(!subtask.isDone());
        return toDto(taskRepository.save(task));
    }

    @Transactional
    public void reorderTasks(List<String> orderedIds) {
        if (orderedIds == null || orderedIds.isEmpty()) return;
        List<Task> tasks = taskRepository.findAllById(orderedIds);
        for (int i = 0; i < orderedIds.size(); i++) {
            String taskId = orderedIds.get(i);
            int order = i;
            tasks.stream()
                    .filter(t -> t.getId().equals(taskId))
                    .findFirst()
                    .ifPresent(t -> t.setSortOrder(order));
        }
        taskRepository.saveAll(tasks);
    }

    @Transactional
    public void deleteTask(String id) {
        if (!taskRepository.existsById(id)) {
            throw new ResourceNotFoundException("Task not found: " + id);
        }
        taskRepository.deleteById(id);
    }

    private void handleCompletionTransition(Task task, boolean wasCompleted) {
        boolean isCompleted = "completed".equals(task.getStatus());
        if (!wasCompleted && isCompleted) {
            task.setCompletedAt(LocalDate.now());
            spawnNextRecurrenceIfNeeded(task);
        } else if (!isCompleted) {
            task.setCompletedAt(null);
        }
    }

    private void spawnNextRecurrenceIfNeeded(Task completedTask) {
        String rec = completedTask.getRecurrence();
        if (rec == null || "none".equals(rec)) return;

        LocalDate baseDate = completedTask.getPlannedDate() != null ? completedTask.getPlannedDate() : LocalDate.now();
        LocalDate nextDate = switch (rec) {
            case "daily" -> baseDate.plusDays(1);
            case "weekly" -> baseDate.plusWeeks(1);
            case "monthly" -> baseDate.plusMonths(1);
            case "weekdays" -> {
                LocalDate candidate = baseDate.plusDays(1);
                while (candidate.getDayOfWeek() == DayOfWeek.SATURDAY || candidate.getDayOfWeek() == DayOfWeek.SUNDAY) {
                    candidate = candidate.plusDays(1);
                }
                yield candidate;
            }
            default -> null;
        };

        if (nextDate == null) return;
        if (taskRepository.existsByTitleAndPlannedDateAndStatusNot(completedTask.getTitle(), nextDate, "completed")) {
            return;
        }

        int nextOrder = taskRepository.findMaxSortOrder() + 1;
        Task spawned = Task.builder()
                .id(generateId("t"))
                .title(completedTask.getTitle())
                .category(completedTask.getCategory())
                .activity(completedTask.getActivity())
                .priority(completedTask.getPriority())
                .status("not_started")
                .plannedDate(nextDate)
                .startTime(completedTask.getStartTime())
                .duration(completedTask.getDuration())
                .deadline(completedTask.getDeadline())
                .notes(completedTask.getNotes())
                .lowEnergyText(completedTask.getLowEnergyText())
                .isBig3(false)
                .recurrence(completedTask.getRecurrence())
                .leaveGoalId(completedTask.getLeaveGoalId())
                .sortOrder(nextOrder)
                .completedAt(null)
                .build();

        if (completedTask.getSubtasks() != null) {
            for (int i = 0; i < completedTask.getSubtasks().size(); i++) {
                Subtask src = completedTask.getSubtasks().get(i);
                spawned.getSubtasks().add(Subtask.builder()
                        .id(generateId("st"))
                        .task(spawned)
                        .title(src.getTitle())
                        .done(false)
                        .sortOrder(i)
                        .build());
            }
        }
        taskRepository.save(spawned);
    }

    private void applySubtasks(Task task, List<SubtaskDto> subtaskDtos) {
        task.getSubtasks().clear();
        if (subtaskDtos == null) return;
        for (int i = 0; i < subtaskDtos.size(); i++) {
            SubtaskDto dto = subtaskDtos.get(i);
            if (dto.title() == null || dto.title().isBlank()) continue;
            String subId = (dto.id() != null && !dto.id().isBlank()) ? dto.id() : generateId("st");
            task.getSubtasks().add(Subtask.builder()
                    .id(subId)
                    .task(task)
                    .title(dto.title().trim())
                    .done(dto.done())
                    .sortOrder(i)
                    .build());
        }
    }

    private Category resolveCategory(String categoryId) {
        if (categoryId != null && !categoryId.isBlank()) {
            return categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + categoryId));
        }
        return categoryRepository.findAll().stream()
                .findFirst()
                .orElseThrow(() -> new BadRequestException("No categories exist. Create a category first."));
    }

    private String normalizeOption(String value, Set<String> allowed, String defaultVal, String fieldName) {
        if (value == null || value.isBlank()) return defaultVal;
        String lower = value.trim().toLowerCase();
        if (!allowed.contains(lower)) {
            throw new BadRequestException("Invalid " + fieldName + ": " + value + ". Allowed: " + allowed);
        }
        return lower;
    }

    private String nullToEmpty(String s) {
        return s == null ? "" : s;
    }

    private String generateId(String prefix) {
        return prefix + "_" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    }

    private TaskDto toDto(Task task) {
        List<SubtaskDto> subDtos = task.getSubtasks() == null
                ? List.of()
                : task.getSubtasks().stream()
                        .map(st -> new SubtaskDto(st.getId(), st.getTitle(), st.isDone()))
                        .toList();

        return new TaskDto(
                task.getId(),
                task.getTitle(),
                task.getCategory().getId(),
                task.getActivity(),
                task.getPriority(),
                task.getStatus(),
                task.getPlannedDate(),
                task.getStartTime(),
                task.getDuration(),
                task.getDeadline(),
                task.getNotes(),
                task.getLowEnergyText(),
                task.isBig3(),
                task.getRecurrence(),
                task.getLeaveGoalId(),
                task.getSortOrder(),
                task.getCompletedAt(),
                subDtos,
                task.getCreatedAt(),
                task.getUpdatedAt()
        );
    }
}
