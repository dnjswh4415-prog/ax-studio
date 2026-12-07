package com.localfunding.ax.service;

import com.localfunding.ax.dto.AxShippingPlanCalculation;
import com.localfunding.ax.dto.AxShippingPlanRequest;
import com.localfunding.ax.dto.AxShippingPlanResponse;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 4단계 제작·배송 계획 서비스.
 * 판매계획의 제작 수량, 예상 판매량, 배송비는 클라이언트를 신뢰하지 않고 DB에서 읽습니다.
 */
@Service
public class AxShippingPlanService {
    private final JdbcTemplate jdbc;

    public AxShippingPlanService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private record SalesInfo(int quantity, int expectedSales, long shippingCost,
                             String status, LocalDateTime updatedAt) {
        boolean confirmed() { return "CONFIRMED".equals(status); }
    }

    private record SavedPlan(AxShippingPlanRequest inputs, String status,
                             int salesQuantity, int salesExpected, long salesShippingCost,
                             LocalDateTime salesUpdatedAt, LocalDateTime createdAt,
                             LocalDateTime updatedAt, LocalDateTime confirmedAt) {}

    private void checkOwner(long projectId, long userId, boolean editing) {
        List<String> statuses = jdbc.query("""
                SELECT status FROM ax_projects WHERE id = ? AND user_id = ?
                """, (rs, n) -> rs.getString("status"), projectId, userId);
        if (statuses.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "본인의 AX 프로젝트를 찾을 수 없습니다.");
        }
        // 완료 프로젝트도 재수정할 수 있다는 정책. 삭제/차단 상태만 편집 제한.
        if (editing && ("DELETED".equals(statuses.get(0)) || "BLOCKED".equals(statuses.get(0)))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이 프로젝트는 수정할 수 없습니다.");
        }
    }

    private SalesInfo sales(long projectId, boolean lock) {
        String sql = """
                SELECT production_quantity, expected_sales, shipping_cost, status, updated_at
                FROM ax_sales_plans WHERE ax_project_id = ?
                """ + (lock ? " FOR UPDATE" : "");
        List<SalesInfo> rows = jdbc.query(sql, (rs, n) -> new SalesInfo(
                rs.getInt("production_quantity"), rs.getInt("expected_sales"),
                rs.getLong("shipping_cost"), rs.getString("status"),
                // MySQL DATETIME is a wall-clock value, not an instant. Avoid timezone conversion via Timestamp.
                rs.getObject("updated_at", LocalDateTime.class)), projectId);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "판매 계획을 먼저 저장해주세요.");
        }
        return rows.get(0);
    }

    private void validate(AxShippingPlanRequest request) {
        if (request == null || request.productionMethod() == null ||
                request.productionStartDate() == null || request.dailyCapacity() == null ||
                request.bufferDays() == null || request.packingDays() == null ||
                request.sampleQuantity() == null || request.defectQuantity() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "제작·배송 입력값을 모두 입력해주세요.");
        }
        if (!List.of("직접 제작", "제작 업체").contains(request.productionMethod())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "지원하지 않는 제작 방식입니다.");
        }
        if (request.dailyCapacity() < 1 || request.dailyCapacity() > 1_000_000 ||
                request.bufferDays() < 0 || request.bufferDays() > 3650 ||
                request.packingDays() < 0 || request.packingDays() > 3650 ||
                request.sampleQuantity() < 0 || request.sampleQuantity() > 1_000_000 ||
                request.defectQuantity() < 0 || request.defectQuantity() > 1_000_000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "수량과 일수의 허용 범위를 확인해주세요.");
        }
    }

    private AxShippingPlanCalculation compute(AxShippingPlanRequest request, SalesInfo sales) {
        validate(request);
        if (sales.quantity() <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "판매 계획의 제작 수량을 1개 이상으로 확정해주세요.");
        }
        long reserved = (long) request.sampleQuantity() + request.defectQuantity();
        if (reserved > sales.quantity()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "샘플 및 불량 대비 수량이 제작 수량을 초과합니다.");
        }
        int workingDays = (int) ((sales.quantity() + (long) request.dailyCapacity() - 1) / request.dailyCapacity());
        int productionDays = workingDays + request.bufferDays();
        int available = (int) (sales.quantity() - reserved);
        try {
            LocalDate finish = request.productionStartDate().plusDays(productionDays);
            LocalDate shipping = finish.plusDays(request.packingDays());
            return new AxShippingPlanCalculation(
                    sales.quantity(), sales.expectedSales(), sales.shippingCost(),
                    workingDays, productionDays, available, finish, shipping,
                    available >= sales.expectedSales()
            );
        } catch (DateTimeException | ArithmeticException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "계산 가능한 제작 시작 날짜가 아닙니다.");
        }
    }

    @Transactional(readOnly = true)
    public AxShippingPlanCalculation calculate(long projectId, long userId, AxShippingPlanRequest request) {
        checkOwner(projectId, userId, false);
        return compute(request, sales(projectId, false));
    }

    @Transactional
    public AxShippingPlanResponse saveDraft(long projectId, long userId, AxShippingPlanRequest request) {
        checkOwner(projectId, userId, true);
        SalesInfo currentSales = sales(projectId, true);
        AxShippingPlanCalculation calculated = compute(request, currentSales);
        try {
            SavedPlan existing = readSaved(projectId, true);
            if ("CONFIRMED".equals(existing.status()) && existing.inputs().equals(request)
                    && !isStale(existing, currentSales)) return findSaved(projectId, currentSales);
        } catch (ResponseStatusException ex) {
            if (!HttpStatus.NOT_FOUND.equals(ex.getStatusCode())) throw ex;
        }
        jdbc.update("""
                INSERT INTO ax_shipping_plans (
                  ax_project_id, production_method, production_start_date,
                  daily_capacity, buffer_days, packing_days, sample_quantity, defect_quantity,
                  sales_quantity_snapshot, sales_expected_snapshot, sales_shipping_cost_snapshot,
                  sales_updated_at_snapshot, status, confirmed_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'DRAFT', NULL)
                ON DUPLICATE KEY UPDATE
                  production_method = VALUES(production_method),
                  production_start_date = VALUES(production_start_date),
                  daily_capacity = VALUES(daily_capacity),
                  buffer_days = VALUES(buffer_days),
                  packing_days = VALUES(packing_days),
                  sample_quantity = VALUES(sample_quantity),
                  defect_quantity = VALUES(defect_quantity),
                  sales_quantity_snapshot = VALUES(sales_quantity_snapshot),
                  sales_expected_snapshot = VALUES(sales_expected_snapshot),
                  sales_shipping_cost_snapshot = VALUES(sales_shipping_cost_snapshot),
                  sales_updated_at_snapshot = VALUES(sales_updated_at_snapshot),
                  status = 'DRAFT',
                  confirmed_at = NULL,
                  updated_at = CURRENT_TIMESTAMP(6)
                """, projectId, request.productionMethod(), request.productionStartDate(),
                request.dailyCapacity(), request.bufferDays(), request.packingDays(),
                request.sampleQuantity(), request.defectQuantity(),
                calculated.productionQuantity(), calculated.expectedSales(), calculated.shippingCost(),
                currentSales.updatedAt());
        return findSaved(projectId, currentSales);
    }

    @Transactional
    public AxShippingPlanResponse confirm(long projectId, long userId) {
        checkOwner(projectId, userId, true);
        SalesInfo current = sales(projectId, true);
        if (!current.confirmed()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "판매 계획을 먼저 확정해주세요.");
        }
        SavedPlan saved = readSaved(projectId, true);
        if (isStale(saved, current)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "판매 계획이 수정됐어요. 제작·배송 계획을 다시 저장하고 검토해주세요.");
        }
        AxShippingPlanCalculation calculated = compute(saved.inputs(), current);
        if (!calculated.canFulfillExpectedSales()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "판매 가능 수량이 예상 판매량보다 적습니다. 재고 수량을 수정해주세요.");
        }
        jdbc.update("""
                UPDATE ax_shipping_plans
                SET status = 'CONFIRMED', confirmed_at = COALESCE(confirmed_at, CURRENT_TIMESTAMP(6)),
                    updated_at = CURRENT_TIMESTAMP(6)
                WHERE ax_project_id = ? AND status <> 'CONFIRMED'
                """, projectId);
        return findSaved(projectId, current);
    }

    @Transactional(readOnly = true)
    public AxShippingPlanResponse get(long projectId, long userId) {
        checkOwner(projectId, userId, false);
        return findSaved(projectId, sales(projectId, false));
    }

    private boolean isStale(SavedPlan plan, SalesInfo current) {
        return plan.salesQuantity() != current.quantity()
                || plan.salesExpected() != current.expectedSales()
                || plan.salesShippingCost() != current.shippingCost();
    }

    private AxShippingPlanResponse findSaved(long projectId, SalesInfo current) {
        SavedPlan plan = readSaved(projectId, false);
        SalesInfo original = new SalesInfo(plan.salesQuantity(), plan.salesExpected(),
                plan.salesShippingCost(), "CONFIRMED", plan.salesUpdatedAt());
        return new AxShippingPlanResponse(
                projectId, plan.status(), plan.inputs(),
                compute(plan.inputs(), original), isStale(plan, current), current.confirmed(),
                plan.createdAt(), plan.updatedAt(), plan.confirmedAt());
    }

    private SavedPlan readSaved(long projectId, boolean lock) {
        String sql = """
                SELECT production_method, production_start_date, daily_capacity,
                       buffer_days, packing_days, sample_quantity, defect_quantity,
                       sales_quantity_snapshot, sales_expected_snapshot, sales_shipping_cost_snapshot,
                       sales_updated_at_snapshot, status, created_at, updated_at, confirmed_at
                FROM ax_shipping_plans WHERE ax_project_id = ?
                """ + (lock ? " FOR UPDATE" : "");
        List<SavedPlan> rows = jdbc.query(sql, (rs, row) -> parseSaved(rs), projectId);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "저장된 제작·배송 계획이 없습니다.");
        }
        return rows.get(0);
    }

    private SavedPlan parseSaved(ResultSet rs) throws SQLException {
        var confirmed = rs.getObject("confirmed_at", LocalDateTime.class);
        return new SavedPlan(
                new AxShippingPlanRequest(
                        rs.getString("production_method"), rs.getDate("production_start_date").toLocalDate(),
                        rs.getInt("daily_capacity"), rs.getInt("buffer_days"), rs.getInt("packing_days"),
                        rs.getInt("sample_quantity"), rs.getInt("defect_quantity")),
                rs.getString("status"), rs.getInt("sales_quantity_snapshot"),
                rs.getInt("sales_expected_snapshot"), rs.getLong("sales_shipping_cost_snapshot"),
                rs.getObject("sales_updated_at_snapshot", LocalDateTime.class),
                rs.getObject("created_at", LocalDateTime.class),
                rs.getObject("updated_at", LocalDateTime.class),
                confirmed);
    }
}
