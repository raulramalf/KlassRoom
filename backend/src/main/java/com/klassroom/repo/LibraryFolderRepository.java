package com.klassroom.repo;

import com.klassroom.domain.LibraryFolder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface LibraryFolderRepository extends JpaRepository<LibraryFolder, Long> {
    List<LibraryFolder> findByCourseIdOrderByNameAsc(Long courseId);

    long countByCourseId(Long courseId);

    long countByParentId(Long parentId);

    /** ¿Hay otra carpeta con ese nombre (sin distinguir mayúsculas) en la misma carpeta madre? parentId nulo = raíz. */
    @Query("""
        select count(f) > 0 from LibraryFolder f
        where f.course.id = :courseId and lower(f.name) = lower(:name)
          and ((:parentId is null and f.parent is null) or f.parent.id = :parentId)
          and (:excludeId is null or f.id <> :excludeId)""")
    boolean nameTaken(Long courseId, Long parentId, String name, Long excludeId);
}
