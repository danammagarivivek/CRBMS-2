package com.crbms.modules.booking.service;

import com.crbms.common.exception.ConflictException;
import com.crbms.modules.auditlog.service.AuditLogService;
import com.crbms.modules.booking.domain.Booking;
import com.crbms.modules.booking.domain.BookingStatus;
import com.crbms.modules.booking.dto.BookingDto;
import com.crbms.modules.booking.dto.CreateBookingRequest;
import com.crbms.modules.booking.repository.BookingRepository;
import com.crbms.modules.maintenance.repository.MaintenanceRepository;
import com.crbms.modules.notification.service.NotificationService;
import com.crbms.modules.resource.domain.Resource;
import com.crbms.modules.resource.domain.ResourceCategory;
import com.crbms.modules.resource.domain.ResourceStatus;
import com.crbms.modules.resource.repository.ResourceRepository;
import com.crbms.modules.user.domain.Role;
import com.crbms.modules.user.domain.User;
import com.crbms.modules.user.repository.UserRepository;
import com.crbms.modules.waitlist.service.WaitlistService;
import com.crbms.security.UserPrincipal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private ResourceRepository resourceRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private MaintenanceRepository maintenanceRepository;
    @Mock
    private NotificationService notificationService;
    @Mock
    private WaitlistService waitlistService;
    @Mock
    private AuditLogService auditLogService;

    @InjectMocks
    private BookingService bookingService;

    private User mockUser;
    private Resource mockResource;
    private UserPrincipal mockPrincipal;

    @BeforeEach
    void setUp() {
        mockUser = User.builder().id(1L).email("employee@company.com").fullName("Test User").role(Role.EMPLOYEE).isActive(true).build();
        mockResource = Resource.builder().id(10L).name("Conf Room Alpha").category(ResourceCategory.MEETING_ROOM).location("Floor 2").capacity(10).requiresApproval(false).status(ResourceStatus.AVAILABLE).isDeleted(false).build();
        mockPrincipal = UserPrincipal.create(mockUser);
    }

    @Test
    @DisplayName("Should successfully create a booking when slot is free")
    void shouldCreateBookingSuccessfully() {
        CreateBookingRequest request = new CreateBookingRequest();
        request.setResourceId(10L);
        request.setStartTime(LocalDateTime.now().plusHours(1));
        request.setEndTime(LocalDateTime.now().plusHours(2));
        request.setPurpose("Sprint Planning");

        when(userRepository.findById(1L)).thenReturn(Optional.of(mockUser));
        when(resourceRepository.findById(10L)).thenReturn(Optional.of(mockResource));
        when(maintenanceRepository.findConflictingMaintenance(any(), any(), any())).thenReturn(Collections.emptyList());
        when(bookingRepository.findConflictingBookings(any(), any(), any())).thenReturn(Collections.emptyList());
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> {
            Booking b = invocation.getArgument(0);
            b.setId(100L);
            return b;
        });

        BookingDto result = bookingService.createBooking(request, mockPrincipal);

        assertNotNull(result);
        assertEquals("BK-", result.getBookingReference().substring(0, 3));
        assertEquals(BookingStatus.CONFIRMED, result.getStatus());
        verify(bookingRepository, times(1)).save(any(Booking.class));
    }

    @Test
    @DisplayName("Should throw ConflictException when double booking occurs")
    void shouldThrowConflictWhenDoubleBooking() {
        CreateBookingRequest request = new CreateBookingRequest();
        request.setResourceId(10L);
        request.setStartTime(LocalDateTime.now().plusHours(1));
        request.setEndTime(LocalDateTime.now().plusHours(2));
        request.setPurpose("Sprint Planning");

        Booking existing = Booking.builder().id(50L).resource(mockResource).user(mockUser).build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(mockUser));
        when(resourceRepository.findById(10L)).thenReturn(Optional.of(mockResource));
        when(maintenanceRepository.findConflictingMaintenance(any(), any(), any())).thenReturn(Collections.emptyList());
        when(bookingRepository.findConflictingBookings(any(), any(), any())).thenReturn(List.of(existing));

        assertThrows(ConflictException.class, () -> bookingService.createBooking(request, mockPrincipal));
        verify(bookingRepository, never()).save(any());
    }
}
