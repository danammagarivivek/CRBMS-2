package com.crbms.modules.analytics.controller;

import com.crbms.common.response.ApiResponse;
import com.crbms.modules.analytics.service.AnalyticsService;
import com.crbms.modules.analytics.service.ReportExportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/analytics")
@RequiredArgsConstructor
@Tag(name = "Analytics & Reports Module", description = "Endpoints for resource utilization metrics and PDF/Excel/CSV exports")
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final ReportExportService reportExportService;

    @GetMapping("/dashboard")
    @Operation(summary = "Get system-wide analytics summary metrics")
    public ResponseEntity<ApiResponse<AnalyticsService.SystemStatsSummary>> getDashboardStats() {
        return ResponseEntity.ok(ApiResponse.success(analyticsService.getSystemDashboardStats()));
    }

    @GetMapping("/export/csv")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESOURCE_MANAGER')")
    @Operation(summary = "Export booking reports as CSV")
    public ResponseEntity<byte[]> exportCsv() {
        byte[] data = reportExportService.generateBookingCsvReport();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=booking_report.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(data);
    }

    @GetMapping("/export/excel")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESOURCE_MANAGER')")
    @Operation(summary = "Export booking reports as Excel (.xlsx)")
    public ResponseEntity<byte[]> exportExcel() {
        byte[] data = reportExportService.generateBookingExcelReport();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=booking_report.xlsx")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }

    @GetMapping("/export/pdf")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESOURCE_MANAGER')")
    @Operation(summary = "Export utilization summary report as PDF")
    public ResponseEntity<byte[]> exportPdf() {
        byte[] data = reportExportService.generateBookingPdfReport();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=utilization_report.pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(data);
    }
}
