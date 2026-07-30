package com.tripmind.api.export;

import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import com.tripmind.api.expense.Expense;
import com.tripmind.api.recommendation.RecommendationService;
import com.tripmind.api.recommendation.dto.TripPlanResponse;
import com.tripmind.api.trip.Trip;
import com.tripmind.api.trip.TripService;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReportService {

    private final TripService tripService;
    private final RecommendationService recommendationService;

    public ReportService(TripService tripService, RecommendationService recommendationService) {
        this.tripService = tripService;
        this.recommendationService = recommendationService;
    }

    @Transactional(readOnly = true)
    public byte[] excel(Long tripId) {
        Trip trip = tripService.getOwnedTrip(tripId);
        TripPlanResponse plan = recommendationService.get(tripId);
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet itinerary = workbook.createSheet("Itinerary");
            row(itinerary, 0, "Day", "Activities");
            for (int i = 0; i < plan.itinerary().size(); i++) {
                TripPlanResponse.DayPlan day = plan.itinerary().get(i);
                row(itinerary, i + 1, String.valueOf(day.day()), String.join(", ", day.activities()));
            }

            Sheet expenses = workbook.createSheet("Expense Breakdown");
            row(expenses, 0, "Category", "Amount");
            BigDecimal total = BigDecimal.ZERO;
            for (int i = 0; i < trip.getExpenses().size(); i++) {
                Expense expense = trip.getExpenses().get(i);
                row(expenses, i + 1, expense.getCategory().name(), expense.getAmount().toPlainString());
                total = total.add(expense.getAmount());
            }
            row(expenses, trip.getExpenses().size() + 1, "TOTAL", total.toPlainString());

            Sheet packing = workbook.createSheet("Packing Checklist");
            row(packing, 0, "Item");
            for (int i = 0; i < plan.packingChecklist().size(); i++) {
                row(packing, i + 1, plan.packingChecklist().get(i));
            }

            for (int i = 0; i < workbook.getNumberOfSheets(); i++) {
                workbook.getSheetAt(i).autoSizeColumn(0);
                workbook.getSheetAt(i).autoSizeColumn(1);
            }

            workbook.write(out);
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Could not generate Excel report", ex);
        }
    }

    @Transactional(readOnly = true)
    public byte[] pdf(Long tripId) {
        Trip trip = tripService.getOwnedTrip(tripId);
        TripPlanResponse plan = recommendationService.get(tripId);
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document();
            PdfWriter.getInstance(document, out);
            document.open();

            Font heading = new Font(Font.HELVETICA, 18, Font.BOLD);
            Font subheading = new Font(Font.HELVETICA, 13, Font.BOLD);
            document.add(new Paragraph("TripMind AI Travel Plan", heading));
            document.add(new Paragraph(trip.getDestination() + " - " + trip.getDays() + " days, " + trip.getTravelMonth()));
            document.add(new Paragraph("Budget: INR " + trip.getBudget().toPlainString()));
            document.add(new Paragraph("Preferences: " + trip.getPreferences()));
            document.add(new Paragraph(" "));

            section(document, subheading, "Day-wise Itinerary");
            for (TripPlanResponse.DayPlan day : plan.itinerary()) {
                document.add(new Paragraph("Day " + day.day() + ": " + String.join(", ", day.activities())));
            }

            section(document, subheading, "Hotel Suggestions");
            for (TripPlanResponse.HotelSuggestion hotel : plan.hotels()) {
                document.add(new Paragraph(hotel.type() + ": " + hotel.name() + " - " + hotel.note()));
            }

            section(document, subheading, "Food Recommendations");
            for (String food : plan.foodRecommendations()) {
                document.add(new Paragraph("- " + food));
            }

            section(document, subheading, "Expense Breakdown");
            BigDecimal total = BigDecimal.ZERO;
            for (Expense expense : trip.getExpenses()) {
                document.add(new Paragraph(expense.getCategory().name() + ": INR " + expense.getAmount().toPlainString()));
                total = total.add(expense.getAmount());
            }
            document.add(new Paragraph("Total: INR " + total.toPlainString()));

            section(document, subheading, "Packing Checklist");
            for (String item : plan.packingChecklist()) {
                document.add(new Paragraph("- " + item));
            }

            section(document, subheading, "Travel Tips");
            for (String tip : plan.travelTips()) {
                document.add(new Paragraph("- " + tip));
            }

            document.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Could not generate PDF report", ex);
        }
    }

    private void row(Sheet sheet, int rowNumber, String... values) {
        Row row = sheet.createRow(rowNumber);
        for (int i = 0; i < values.length; i++) {
            row.createCell(i).setCellValue(values[i]);
        }
    }

    private void section(Document document, Font font, String title) throws com.lowagie.text.DocumentException {
        document.add(new Paragraph(" "));
        document.add(new Paragraph(title, font));
    }
}
