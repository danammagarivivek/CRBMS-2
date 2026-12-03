package com.crbms.config;

import com.crbms.modules.department.domain.Department;
import com.crbms.modules.department.repository.DepartmentRepository;
import com.crbms.modules.resource.domain.Resource;
import com.crbms.modules.resource.domain.ResourceCategory;
import com.crbms.modules.resource.domain.ResourceStatus;
import com.crbms.modules.resource.repository.ResourceRepository;
import com.crbms.modules.user.domain.Role;
import com.crbms.modules.user.domain.User;
import com.crbms.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final ResourceRepository resourceRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        log.info("Checking database seed data initialization...");

        // 1. Seed Departments
        if (departmentRepository.count() == 0) {
            log.info("Seeding default enterprise departments...");
            Department eng = departmentRepository.save(Department.builder().name("Engineering").code("ENG").description("Software Development and Systems Engineering").build());
            Department hr = departmentRepository.save(Department.builder().name("Human Resources").code("HR").description("Talent Acquisition and People Ops").build());
            Department pm = departmentRepository.save(Department.builder().name("Product Management").code("PM").description("Product Strategy & Delivery").build());
            Department exec = departmentRepository.save(Department.builder().name("Executive Leadership").code("EXEC").description("Executive Management").build());
            Department ops = departmentRepository.save(Department.builder().name("Operations").code("OPS").description("Corporate Facilities & IT Infrastructure").build());

            // 2. Seed Default Accounts
            seedUser("admin@company.com", "System Administrator", "Password123!", Role.ADMIN, exec);
            seedUser("manager@company.com", "Sarah Jenkins (Resource Manager)", "Password123!", Role.RESOURCE_MANAGER, ops);
            seedUser("employee@company.com", "Alex Turner (Software Engineer)", "Password123!", Role.EMPLOYEE, eng);
            seedUser("john.doe@company.com", "John Doe (HR Specialist)", "Password123!", Role.EMPLOYEE, hr);
        }

        // 3. Seed Default Corporate Resources
        if (resourceRepository.count() == 0) {
            log.info("Seeding corporate resources...");
            seedResource("MacBook Pro 16\" M3 Max", ResourceCategory.LAPTOP, "IT Desk - Floor 3", 1, "High performance Apple M3 Max developer laptop", false, ResourceStatus.AVAILABLE);
            seedResource("Conference Room Alpha", ResourceCategory.MEETING_ROOM, "Building A - Floor 4", 12, "Executive conference room equipped with 4K display and video conferencing", true, ResourceStatus.AVAILABLE);
            seedResource("Conference Room Beta", ResourceCategory.MEETING_ROOM, "Building A - Floor 2", 6, "Team huddle meeting space with whiteboard and HDMI input", false, ResourceStatus.AVAILABLE);
            seedResource("Sony 4K Laser Projector Kit", ResourceCategory.PROJECTOR, "AV Locker Room B", 1, "Portable 4000 Lumens 4K Projector with tripod screen", false, ResourceStatus.AVAILABLE);
            seedResource("Corporate EV Shuttle #04", ResourceCategory.VEHICLE, "Sub-Basement Parking Bay P2-44", 5, "Tesla Model Y Corporate Shuttle for client visits", true, ResourceStatus.AVAILABLE);
            seedResource("Ergonomic Workstation Desk #102", ResourceCategory.WORKSTATION, "Open Workspace Area - Zone B", 1, "Height-adjustable standing desk with dual 27\" monitors", false, ResourceStatus.AVAILABLE);
        }

        log.info("Database seed initialization completed successfully.");
    }

    private void seedUser(String email, String fullName, String rawPassword, Role role, Department department) {
        if (!userRepository.existsByEmail(email)) {
            User user = User.builder()
                    .email(email)
                    .fullName(fullName)
                    .passwordHash(passwordEncoder.encode(rawPassword))
                    .role(role)
                    .department(department)
                    .isActive(true)
                    .build();
            userRepository.save(user);
            log.info("Seeded user account: {} [{}]", email, role);
        }
    }

    private void seedResource(String name, ResourceCategory category, String location, int capacity, String desc, boolean requiresApproval, ResourceStatus status) {
        Resource resource = Resource.builder()
                .name(name)
                .category(category)
                .location(location)
                .capacity(capacity)
                .description(desc)
                .requiresApproval(requiresApproval)
                .status(status)
                .isDeleted(false)
                .build();
        resourceRepository.save(resource);
        log.info("Seeded resource: {} [{}]", name, category);
    }
}
