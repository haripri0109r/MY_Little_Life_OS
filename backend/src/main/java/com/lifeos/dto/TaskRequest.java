package com.lifeos.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record TaskRequest(
        @NotBlank(message = "Task title is required")
        @Size(max = 255, message = "Task title must be at most 255 characters")
        String title,

        String categoryId,
        String activity,
        String priority,
        String status,
        LocalDate plannedDate,
        String startTime,
        Integer duration,
        LocalDate deadline,
        String notes,
        String lowEnergyText,
        Boolean isBig3,
        String recurrence,
        String leaveGoalId,
        @JsonProperty("order") Integer sortOrder,
        List<SubtaskDto> subtasks
) {
}
