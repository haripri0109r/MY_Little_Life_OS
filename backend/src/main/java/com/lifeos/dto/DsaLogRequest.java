package com.lifeos.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record DsaLogRequest(
        @NotBlank(message = "Problem title is required")
        @Size(max = 255, message = "Problem title must be at most 255 characters")
        String title,

        @Size(max = 120, message = "Topic must be at most 120 characters")
        String topic,

        @Size(max = 64, message = "Platform must be at most 64 characters")
        String platform,

        @Size(max = 32, message = "Difficulty must be at most 32 characters")
        String difficulty,

        LocalDate date
) {
}
