package com.lifeos.entity;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "dsa_logs")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DsaLog {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, length = 120)
    @Builder.Default
    private String topic = "General";

    @Column(nullable = false, length = 64)
    @Builder.Default
    private String platform = "NeetCode 150";

    @Column(nullable = false, length = 32)
    @Builder.Default
    private String difficulty = "Medium";

    @Column(name = "solved_date", nullable = false)
    private LocalDate solvedDate;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private Instant updatedAt;
}
