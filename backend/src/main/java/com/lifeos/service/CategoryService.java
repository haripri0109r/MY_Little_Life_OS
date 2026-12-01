package com.lifeos.service;

import com.lifeos.dto.CategoryDto;
import com.lifeos.dto.CategoryRequest;
import com.lifeos.entity.Category;
import com.lifeos.exception.BadRequestException;
import com.lifeos.exception.ResourceNotFoundException;
import com.lifeos.repository.CategoryRepository;
import com.lifeos.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final TaskRepository taskRepository;

    @Transactional(readOnly = true)
    public List<CategoryDto> getAllCategories() {
        return categoryRepository.findAll().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public CategoryDto createCategory(CategoryRequest request) {
        String id = "cat_" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        List<String> cleanActivities = request.activities() == null
                ? new ArrayList<>()
                : request.activities().stream()
                        .map(String::trim)
                        .filter(s -> !s.isEmpty())
                        .distinct()
                        .toList();

        Category category = Category.builder()
                .id(id)
                .name(request.name().trim())
                .swatch(request.swatch() != null && !request.swatch().isBlank() ? request.swatch().trim() : "lavender")
                .activities(new ArrayList<>(cleanActivities))
                .build();

        return toDto(categoryRepository.save(category));
    }

    @Transactional
    public CategoryDto updateCategory(String id, CategoryRequest request) {
        Category category = findEntityById(id);
        category.setName(request.name().trim());
        if (request.swatch() != null && !request.swatch().isBlank()) {
            category.setSwatch(request.swatch().trim());
        }
        if (request.activities() != null) {
            category.getActivities().clear();
            request.activities().stream()
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .distinct()
                    .forEach(category.getActivities()::add);
        }
        return toDto(categoryRepository.save(category));
    }

    @Transactional
    public CategoryDto addActivity(String id, String activityName) {
        String clean = activityName == null ? "" : activityName.trim();
        if (clean.isEmpty()) {
            throw new BadRequestException("Activity name cannot be blank");
        }
        Category category = findEntityById(id);
        if (!category.getActivities().contains(clean)) {
            category.getActivities().add(clean);
            categoryRepository.save(category);
        }
        return toDto(category);
    }

    @Transactional
    public CategoryDto removeActivity(String id, String activityName) {
        Category category = findEntityById(id);
        category.getActivities().removeIf(a -> a.equals(activityName));
        return toDto(categoryRepository.save(category));
    }

    @Transactional
    public void deleteCategory(String id) {
        List<Category> all = categoryRepository.findAll();
        if (all.size() <= 1) {
            throw new BadRequestException("Cannot delete the last remaining category");
        }
        Category target = all.stream()
                .filter(c -> c.getId().equals(id))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + id));

        Category fallback = all.stream()
                .filter(c -> !c.getId().equals(id))
                .findFirst()
                .orElseThrow();

        taskRepository.reassignCategory(id, fallback);
        categoryRepository.delete(target);
    }

    public Category findEntityById(String id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + id));
    }

    private CategoryDto toDto(Category category) {
        return new CategoryDto(
                category.getId(),
                category.getName(),
                category.getSwatch(),
                List.copyOf(category.getActivities())
        );
    }
}
