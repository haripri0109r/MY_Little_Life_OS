package com.lifeos.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record TaskDto(
        String id,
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
        boolean isBig3,
        String recurrence,
        String leaveGoalId,
        @JsonProperty("order") Integer sortOrder,
        LocalDate completedAt,
        List<SubtaskDto> subtasks,
        Instant createdAt,
        Instant updatedAt
) {
}
