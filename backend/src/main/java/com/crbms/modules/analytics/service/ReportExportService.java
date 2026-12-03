package com.crbms.modules.analytics.service;

import com.crbms.modules.booking.domain.Booking;
import com.crbms.modules.booking.repository.BookingRepository;
import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.PrintWriter;

@Service
@RequiredArgsConstructor
public class ReportExportService {

    private final BookingRepository bookingRepository;

    @Transactional(readOnly = true)
    public byte[] generateBookingCsvReport() {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        PrintWriter writer = new PrintWriter(out);

        writer.println("Booking Reference,User,Email,Resource,Category,Start Time,End Time,Status,Purpose");
        for (Booking b : bookingRepository.findAll()) {
            writer.printf("\"%s\",\"%s\",\"%s\",\"%s\",\"%s\",\"%s\",\"%s\",\"%s\",\"%s\"%n",
                    b.getBookingReference(),
                    b.getUser().getFullName(),
                    b.getUser().getEmail(),
                    b.getResource().getName(),
                    b.getResource().getCategory(),
                    b.getStartTime(),
                    b.getEndTime(),
                    b.getStatus(),
                    b.getPurpose() != null ? b.getPurpose().replace("\"", "\"\"") : "");
        }
        writer.flush();
        return out.toByteArray();
    }

    @Transactional(readOnly = true)
    public byte[] generateBookingExcelReport() {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Bookings");

            Row headerRow = sheet.createRow(0);
            String[] headers = {"Reference", "User Name", "Email", "Resource", "Category", "Start Time", "End Time", "Status"};
            for (int i = 0; i < headers.length; i++) {
                headerRow.createCell(i).setCellValue(headers[i]);
            }

            int rowIdx = 1;
            for (Booking b : bookingRepository.findAll()) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(b.getBookingReference());
                row.createCell(1).setCellValue(b.getUser().getFullName());
                row.createCell(2).setCellValue(b.getUser().getEmail());
                row.createCell(3).setCellValue(b.getResource().getName());
                row.createCell(4).setCellValue(b.getResource().getCategory().name());
                row.createCell(5).setCellValue(b.getStartTime().toString());
                row.createCell(6).setCellValue(b.getEndTime().toString());
                row.createCell(7).setCellValue(b.getStatus().name());
            }

            workbook.write(out);
            return out.toByteArray();
        } catch (Exception ex) {
            throw new RuntimeException("Failed to export Excel report", ex);
        }
    }

    @Transactional(readOnly = true)
    public byte[] generateBookingPdfReport() {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document();
            PdfWriter.getInstance(document, out);
            document.open();

            Font fontTitle = new Font(Font.HELVETICA, 18, Font.BOLD);
            Paragraph title = new Paragraph("Corporate Resource Booking System - Utilization Report", fontTitle);
            title.setSpacingAfter(20);
            document.add(title);

            PdfPTable table = new PdfPTable(5);
            table.setWidthPercentage(100);
            table.addCell("Ref");
            table.addCell("User");
            table.addCell("Resource");
            table.addCell("Start Time");
            table.addCell("Status");

            for (Booking b : bookingRepository.findAll()) {
                table.addCell(b.getBookingReference());
                table.addCell(b.getUser().getFullName());
                table.addCell(b.getResource().getName());
                table.addCell(b.getStartTime().toString().replace("T", " "));
                table.addCell(b.getStatus().name());
            }

            document.add(table);
            document.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new RuntimeException("Failed to export PDF report", ex);
        }
    }
}
