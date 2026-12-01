package com.lifeos.entity;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
    name = "tasks",
    indexes = {
        @Index(name = "idx_tasks_planned_date", columnList = "planned_date"),
        @Index(name = "idx_tasks_status", columnList = "status"),
        @Index(name = "idx_tasks_category_id", columnList = "category_id")
    }
)
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Task {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 255)
    private String title;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @Column(length = 150)
    private String activity;

    @Column(nullable = false, length = 16)
    @Builder.Default
    private String priority = "medium";

    @Column(nullable = false, length = 24)
    @Builder.Default
    private String status = "not_started";

    @Column(name = "planned_date")
    private LocalDate plannedDate;

    @Column(name = "start_time", length = 10)
    private String startTime;

    private Integer duration;

    private LocalDate deadline;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "low_energy_text", length = 500)
    private String lowEnergyText;

    @Column(name = "is_big3", nullable = false)
    @Builder.Default
    private boolean isBig3 = false;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String recurrence = "none";

    @Column(name = "leave_goal_id", length = 64)
    private String leaveGoalId;

    @Column(name = "sort_order", nullable = false)
    @Builder.Default
    private Integer sortOrder = 0;

    @Column(name = "completed_at")
    private LocalDate completedAt;

    @OneToMany(mappedBy = "task", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    @Builder.Default
    private List<Subtask> subtasks = new ArrayList<>();

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private Instant updatedAt;
}
