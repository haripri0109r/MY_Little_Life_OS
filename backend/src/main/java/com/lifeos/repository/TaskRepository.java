package com.lifeos.repository;

import com.lifeos.entity.Task;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<Task, String> {

    @EntityGraph(attributePaths = {"category", "subtasks"})
    @Query("""
            SELECT t FROM Task t
            WHERE (:plannedDate IS NULL OR t.plannedDate = :plannedDate)
              AND (:categoryId IS NULL OR t.category.id = :categoryId)
              AND (:status IS NULL OR t.status = :status)
            ORDER BY t.sortOrder ASC, t.createdAt ASC
            """)
    List<Task> findFiltered(
            @Param("plannedDate") LocalDate plannedDate,
            @Param("categoryId") String categoryId,
            @Param("status") String status
    );

    @EntityGraph(attributePaths = {"category", "subtasks"})
    Optional<Task> findWithDetailsById(String id);

    long countByPlannedDateAndIsBig3True(LocalDate plannedDate);

    long countByPlannedDateAndIsBig3TrueAndIdNot(LocalDate plannedDate, String id);

    @Query("SELECT COALESCE(MAX(t.sortOrder), -1) FROM Task t")
    int findMaxSortOrder();

    @Modifying
    @Query("UPDATE Task t SET t.category = :fallback WHERE t.category.id = :oldCategoryId")
    void reassignCategory(@Param("oldCategoryId") String oldCategoryId, @Param("fallback") com.lifeos.entity.Category fallback);

    boolean existsByTitleAndPlannedDateAndStatusNot(String title, LocalDate plannedDate, String status);
}
