package com.lifeos.service;

import com.lifeos.dto.BrainDumpDto;
import com.lifeos.dto.BrainDumpRequest;
import com.lifeos.entity.BrainDumpNote;
import com.lifeos.exception.ResourceNotFoundException;
import com.lifeos.repository.BrainDumpNoteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class BrainDumpService {

    private final BrainDumpNoteRepository brainDumpNoteRepository;

    @Transactional(readOnly = true)
    public List<BrainDumpDto> getAllNotes() {
        return brainDumpNoteRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public BrainDumpDto createNote(BrainDumpRequest request) {
        String id = "bd_" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
        String tag = (request.tag() != null && !request.tag().isBlank()) ? request.tag().trim() : "Thought";

        BrainDumpNote note = BrainDumpNote.builder()
                .id(id)
                .text(request.text().trim())
                .tag(tag)
                .noteDate(LocalDate.now())
                .build();

        return toDto(brainDumpNoteRepository.save(note));
    }

    @Transactional
    public void deleteNote(String id) {
        if (!brainDumpNoteRepository.existsById(id)) {
            throw new ResourceNotFoundException("Brain dump note not found: " + id);
        }
        brainDumpNoteRepository.deleteById(id);
    }

    private BrainDumpDto toDto(BrainDumpNote note) {
        return new BrainDumpDto(
                note.getId(),
                note.getText(),
                note.getTag(),
                note.getNoteDate()
        );
    }
}
