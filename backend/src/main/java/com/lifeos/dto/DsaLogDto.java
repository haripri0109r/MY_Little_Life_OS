package com.lifeos.dto;

import java.time.LocalDate;

public record DsaLogDto(
        String id,
        String title,
        String topic,
        String platform,
        String difficulty,
        LocalDate date
) {
}
