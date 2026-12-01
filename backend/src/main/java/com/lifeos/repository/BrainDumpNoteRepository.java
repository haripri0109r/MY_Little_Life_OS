package com.lifeos.repository;

import com.lifeos.entity.BrainDumpNote;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BrainDumpNoteRepository extends JpaRepository<BrainDumpNote, String> {
    List<BrainDumpNote> findAllByOrderByCreatedAtDesc();
}
