package com.lifeos.controller;

import com.lifeos.dto.DsaLogDto;
import com.lifeos.dto.DsaLogRequest;
import com.lifeos.service.DsaLogService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/dsa-logs")
@RequiredArgsConstructor
public class DsaLogController {

    private final DsaLogService dsaLogService;

    @GetMapping
    public ResponseEntity<List<DsaLogDto>> getAllLogs() {
        return ResponseEntity.ok(dsaLogService.getAllLogs());
    }

    @PostMapping
    public ResponseEntity<DsaLogDto> createLog(@Valid @RequestBody DsaLogRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(dsaLogService.createLog(request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteLog(@PathVariable String id) {
        dsaLogService.deleteLog(id);
        return ResponseEntity.noContent().build();
    }
}
