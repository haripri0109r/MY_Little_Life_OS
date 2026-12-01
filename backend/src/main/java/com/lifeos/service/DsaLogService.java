package com.lifeos.service;

import com.lifeos.dto.DsaLogDto;
import com.lifeos.dto.DsaLogRequest;
import com.lifeos.entity.DsaLog;
import com.lifeos.exception.ResourceNotFoundException;
import com.lifeos.repository.DsaLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DsaLogService {

    private final DsaLogRepository dsaLogRepository;

    @Transactional(readOnly = true)
    public List<DsaLogDto> getAllLogs() {
        return dsaLogRepository.findAllByOrderBySolvedDateDescCreatedAtDesc()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public DsaLogDto createLog(DsaLogRequest request) {
        String id = "dsa_" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);

        DsaLog log = DsaLog.builder()
                .id(id)
                .title(request.title().trim())
                .topic(request.topic() != null && !request.topic().isBlank() ? request.topic().trim() : "General")
                .platform(request.platform() != null && !request.platform().isBlank() ? request.platform().trim() : "NeetCode 150")
                .difficulty(request.difficulty() != null && !request.difficulty().isBlank() ? request.difficulty().trim() : "Medium")
                .solvedDate(request.date() != null ? request.date() : LocalDate.now())
                .build();

        return toDto(dsaLogRepository.save(log));
    }

    @Transactional
    public void deleteLog(String id) {
        if (!dsaLogRepository.existsById(id)) {
            throw new ResourceNotFoundException("DSA log not found: " + id);
        }
        dsaLogRepository.deleteById(id);
    }

    private DsaLogDto toDto(DsaLog log) {
        return new DsaLogDto(
                log.getId(),
                log.getTitle(),
                log.getTopic(),
                log.getPlatform(),
                log.getDifficulty(),
                log.getSolvedDate()
        );
    }
}
