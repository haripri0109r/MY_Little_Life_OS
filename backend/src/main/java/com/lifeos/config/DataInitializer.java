package com.lifeos.config;

import com.lifeos.entity.Category;
import com.lifeos.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final CategoryRepository categoryRepository;

    @Override
    public void run(String... args) {
        if (categoryRepository.count() > 0) {
            return;
        }

        List<Category> defaults = List.of(
                Category.builder()
                        .id("cat_career")
                        .name("Career & Technical Growth")
                        .swatch("lavender")
                        .activities(List.of(
                                "DSA practice (LeetCode / NeetCode 150)",
                                "Java development",
                                "Spring Boot",
                                "Full-stack development",
                                "AI and Agentic AI",
                                "Internship and job applications",
                                "Resume and LinkedIn improvements"
                        ))
                        .build(),
                Category.builder()
                        .id("cat_academic")
                        .name("Academic Growth")
                        .swatch("mist")
                        .activities(List.of(
                                "College subjects",
                                "NPTEL",
                                "Exam preparation",
                                "Notes and revision"
                        ))
                        .build(),
                Category.builder()
                        .id("cat_personal")
                        .name("Personal Growth")
                        .swatch("sand")
                        .activities(List.of(
                                "Reading",
                                "Learning something new",
                                "Communication skills",
                                "Personal projects and experiments"
                        ))
                        .build(),
                Category.builder()
                        .id("cat_health")
                        .name("Health & Wellness")
                        .swatch("sage")
                        .activities(List.of(
                                "Exercise",
                                "Proper sleep",
                                "Healthy eating",
                                "Personal care"
                        ))
                        .build(),
                Category.builder()
                        .id("cat_fun")
                        .name("Fun & Relaxation")
                        .swatch("rose")
                        .activities(List.of(
                                "Movies and series",
                                "Music",
                                "Exploring new things",
                                "Free time"
                        ))
                        .build()
        );

        categoryRepository.saveAll(defaults);
    }
}
