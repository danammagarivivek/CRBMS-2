package com.crbms.modules.booking.controller;

import com.crbms.common.response.ApiResponse;
import com.crbms.common.response.PageResponse;
import com.crbms.modules.booking.dto.BookingDto;
import com.crbms.modules.booking.dto.CancelBookingRequest;
import com.crbms.modules.booking.dto.CreateBookingRequest;
import com.crbms.modules.booking.service.BookingService;
import com.crbms.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/bookings")
@RequiredArgsConstructor
@Tag(name = "Booking Engine Module", description = "Endpoints for creating, modifying, checking in, and cancelling resource bookings")
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    @Operation(summary = "Create single resource booking")
    public ResponseEntity<ApiResponse<BookingDto>> createBooking(
            @Valid @RequestBody CreateBookingRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        BookingDto booking = bookingService.createBooking(request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(booking, "Booking created successfully"));
    }

    @PostMapping("/recurring")
    @Operation(summary = "Create recurring resource bookings")
    public ResponseEntity<ApiResponse<List<BookingDto>>> createRecurringBookings(
            @Valid @RequestBody CreateBookingRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        List<BookingDto> bookings = bookingService.createRecurringBookings(request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(bookings, "Recurring bookings created successfully"));
    }

    @PostMapping("/{id}/check-in")
    @Operation(summary = "Check in to a booked resource")
    public ResponseEntity<ApiResponse<BookingDto>> checkIn(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        BookingDto updated = bookingService.checkIn(id, currentUser);
        return ResponseEntity.ok(ApiResponse.success(updated, "Check-in completed successfully"));
    }

    @PostMapping("/{id}/cancel")
    @Operation(summary = "Cancel an existing booking")
    public ResponseEntity<ApiResponse<BookingDto>> cancelBooking(
            @PathVariable Long id,
            @RequestBody(required = false) CancelBookingRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        String reason = request != null ? request.getReason() : "User requested cancellation";
        BookingDto cancelled = bookingService.cancelBooking(id, reason, currentUser);
        return ResponseEntity.ok(ApiResponse.success(cancelled, "Booking cancelled successfully"));
    }

    @GetMapping("/my-bookings")
    @Operation(summary = "Get current user's booking history")
    public ResponseEntity<ApiResponse<PageResponse<BookingDto>>> getMyBookings(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("startTime").descending());
        return ResponseEntity.ok(ApiResponse.success(bookingService.getUserBookings(currentUser.getId(), pageable)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'RESOURCE_MANAGER')")
    @Operation(summary = "Get all system bookings (Admin / Resource Manager)")
    public ResponseEntity<ApiResponse<PageResponse<BookingDto>>> getAllBookings(
            @RequestParam(required = false) com.crbms.modules.booking.domain.BookingStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(ApiResponse.success(bookingService.getAllBookings(status, pageable)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get booking by ID")
    public ResponseEntity<ApiResponse<BookingDto>> getBookingById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(bookingService.getBookingById(id)));
    }

    @GetMapping("/resource/{resourceId}")
    @Operation(summary = "Get active bookings for a resource within a time range")
    public ResponseEntity<ApiResponse<List<BookingDto>>> getResourceBookings(
            @PathVariable Long resourceId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end
    ) {
        return ResponseEntity.ok(ApiResponse.success(bookingService.getResourceBookingsInRange(resourceId, start, end)));
    }
}
