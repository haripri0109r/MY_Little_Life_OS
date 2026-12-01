package com.lifeos.service;

import com.lifeos.dto.TaskDto;
import com.lifeos.dto.TaskRequest;
import com.lifeos.entity.Category;
import com.lifeos.entity.Task;
import com.lifeos.exception.BadRequestException;
import com.lifeos.repository.CategoryRepository;
import com.lifeos.repository.TaskRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private TaskService taskService;

    private Category careerCategory;

    @BeforeEach
    void setUp() {
        careerCategory = Category.builder()
                .id("cat_career")
                .name("Career & Technical Growth")
                .swatch("lavender")
                .activities(List.of("Spring Boot"))
                .build();
    }

    @Test
    void createTask_shouldEnforceBig3LimitPerDay() {
        LocalDate today = LocalDate.now();
        when(categoryRepository.findById("cat_career")).thenReturn(Optional.of(careerCategory));
        when(taskRepository.countByPlannedDateAndIsBig3True(today)).thenReturn(3L);

        TaskRequest request = new TaskRequest(
                "Fourth Big 3", "cat_career", "Spring Boot", "high", "not_started",
                today, "09:00", 60, null, "", "", true, "none", "", 0, List.of()
        );

        BadRequestException ex = assertThrows(BadRequestException.class, () -> taskService.createTask(request));
        assertTrue(ex.getMessage().contains("big3_limit"));
    }

    @Test
    void markCompleted_shouldSetCompletedAtAndSpawnNextRecurringTask() {
        LocalDate today = LocalDate.now();
        Task existing = Task.builder()
                .id("t_1")
                .title("Daily DSA")
                .category(careerCategory)
                .priority("high")
                .status("not_started")
                .plannedDate(today)
                .isBig3(true)
                .recurrence("daily")
                .sortOrder(0)
                .build();

        when(taskRepository.findWithDetailsById("t_1")).thenReturn(Optional.of(existing));
        when(taskRepository.existsByTitleAndPlannedDateAndStatusNot("Daily DSA", today.plusDays(1), "completed"))
                .thenReturn(false);
        when(taskRepository.findMaxSortOrder()).thenReturn(1);
        when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

        TaskDto result = taskService.markCompleted("t_1");

        assertEquals("completed", result.status());
        assertEquals(today, result.completedAt());
        verify(taskRepository, times(2)).save(any(Task.class));
    }
}
