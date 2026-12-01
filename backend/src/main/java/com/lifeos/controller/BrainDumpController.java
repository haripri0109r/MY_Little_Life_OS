package com.lifeos.controller;

import com.lifeos.dto.BrainDumpDto;
import com.lifeos.dto.BrainDumpRequest;
import com.lifeos.service.BrainDumpService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/brain-dump")
@RequiredArgsConstructor
public class BrainDumpController {

    private final BrainDumpService brainDumpService;

    @GetMapping
    public ResponseEntity<List<BrainDumpDto>> getAllNotes() {
        return ResponseEntity.ok(brainDumpService.getAllNotes());
    }

    @PostMapping
    public ResponseEntity<BrainDumpDto> createNote(@Valid @RequestBody BrainDumpRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(brainDumpService.createNote(request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNote(@PathVariable String id) {
        brainDumpService.deleteNote(id);
        return ResponseEntity.noContent().build();
    }
}
