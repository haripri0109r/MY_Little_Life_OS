package com.lifeos.dto;

import java.time.LocalDate;

public record BrainDumpDto(
        String id,
        String text,
        String tag,
        LocalDate createdAt
) {
}
