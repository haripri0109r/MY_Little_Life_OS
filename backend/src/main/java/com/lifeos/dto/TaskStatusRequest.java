package com.lifeos.dto;

import jakarta.validation.constraints.NotBlank;

public record TaskStatusRequest(
        @NotBlank(message = "Status is required")
        String status
) {
}
