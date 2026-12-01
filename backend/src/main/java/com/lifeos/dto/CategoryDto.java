package com.lifeos.dto;

import java.util.List;

public record CategoryDto(
        String id,
        String name,
        String swatch,
        List<String> activities
) {
}
