package com.lifeos.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BrainDumpRequest(
        @NotBlank(message = "Note text is required")
        String text,

        @Size(max = 32, message = "Tag must be at most 32 characters")
        String tag
) {
}
