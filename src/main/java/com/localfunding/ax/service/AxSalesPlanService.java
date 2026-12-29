package com.localfunding.ax.service;

import com.localfunding.ax.dto.AxSalesPlanCalculation;
import com.localfunding.ax.dto.AxSalesPlanRequest;
import com.localfunding.ax.dto.AxSalesPlanResponse;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class AxSalesPlanService {
    private static final BigDecimal ONE_HUNDRED = new BigDecimal("100");
    private final JdbcTemplate jdbc;

    public AxSalesPlanService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** 읽기는 모든 소유 프로젝트, 변경은 DRAFT/IN_PROGRESS 프로젝트만 허용. */
    private void checkOwner(long projectId, long userId, boolean editing) {
        List<String> statuses = jdbc.query(
                "SELECT status FROM ax_projects WHERE id = ? AND user_id = ?",
                (rs, rowNum) -> rs.getString("status"), projectId, userId);
        if (statuses.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "본인 AX 프로젝트를 찾을 수 없습니다.");
        }
        String status = statuses.get(0);
        if (editing && !"DRAFT".equals(status) && !"IN_PROGRESS".equals(status)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "현재 프로젝트 상태에서는 판매 계획을 수정할 수 없습니다.");
        }
    }

    private void validate(AxSalesPlanRequest r, boolean confirming) {
        if (r == null || r.unitCost() == null || r.productionQuantity() == null
                || r.expectedSales() == null || r.unitPrice() == null
                || r.shippingCost() == null || r.shippingCharged() == null
                || r.fixedCost() == null || r.salesFeePercent() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "판매 계획의 8개 값을 모두 입력해주세요.");
        }
        if (r.unitCost() < 0 || r.unitCost() > 1_000_000_000L
                || r.unitPrice() < 0 || r.unitPrice() > 1_000_000_000L
                || r.shippingCost() < 0 || r.shippingCost() > 1_000_000_000L
                || r.shippingCharged() < 0 || r.shippingCharged() > 1_000_000_000L
                || r.fixedCost() < 0 || r.fixedCost() > 1_000_000_000L
                || r.productionQuantity() < 0 || r.productionQuantity() > 1_000_000
                || r.expectedSales() < 0 || r.expectedSales() > 1_000_000
                || r.salesFeePercent().scale() > 2
                || r.salesFeePercent().compareTo(BigDecimal.ZERO) < 0
                || r.salesFeePercent().compareTo(ONE_HUNDRED) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "금액, 수량 또는 수수료 입력 범위를 확인해주세요.");
        }
        if (r.expectedSales() > r.productionQuantity()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "예상 판매 수량은 전체 제작 수량을 넘을 수 없습니다.");
        }
        if (confirming && (r.productionQuantity() <= 0 || r.unitPrice() <= 0)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "확정하려면 제작 수량과 판매 가격을 0보다 크게 입력해주세요.");
        }
    }

    /**
     * 기존 화면과 동일한 비용 가정:
     * 전체 제작 수량만큼 선제작, 판매 1개당 배송 1건, 수수료는 상품 판매대금에만 부과.
     * 총 수수료는 원 단위 반올림. 세금/반품/할인/미판매 재고 처분비용은 미포함.
     */
    public AxSalesPlanCalculation compute(AxSalesPlanRequest r) {
        validate(r, false);
        BigDecimal price = BigDecimal.valueOf(r.unitPrice());
        BigDecimal sold = BigDecimal.valueOf(r.expectedSales());
        BigDecimal production = BigDecimal.valueOf(r.unitCost())
                .multiply(BigDecimal.valueOf(r.productionQuantity()));
        BigDecimal delivery = BigDecimal.valueOf(r.shippingCost()).multiply(sold);
        BigDecimal commissionPerUnit = price.multiply(r.salesFeePercent())
                .divide(ONE_HUNDRED, 4, RoundingMode.HALF_UP);
        BigDecimal commission = price.multiply(sold)
                .multiply(r.salesFeePercent()).divide(ONE_HUNDRED, 0, RoundingMode.HALF_UP);
        BigDecimal revenue = price.add(BigDecimal.valueOf(r.shippingCharged())).multiply(sold);
        BigDecimal expenses = production.add(delivery).add(commission)
                .add(BigDecimal.valueOf(r.fixedCost()));
        BigDecimal profit = revenue.subtract(expenses);

        BigDecimal contribution = price.add(BigDecimal.valueOf(r.shippingCharged()))
                .subtract(BigDecimal.valueOf(r.shippingCost()))
                .subtract(commissionPerUnit);
        Long breakeven = null;
        if (contribution.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal initialCost = production.add(BigDecimal.valueOf(r.fixedCost()));
            breakeven = initialCost.divide(contribution, 0, RoundingMode.CEILING).longValueExact();
        }
        BigDecimal salesRatio = ratio(r.expectedSales(), r.productionQuantity());
        BigDecimal breakRatio = breakeven == null ? BigDecimal.ZERO
                : ratio(breakeven, r.productionQuantity());
        return new AxSalesPlanCalculation(
                revenue.longValueExact(), expenses.longValueExact(), profit.longValueExact(),
                breakeven,
                production.longValueExact(), delivery.longValueExact(), commission.longValueExact(),
                r.fixedCost(), r.productionQuantity(), r.expectedSales(),
                salesRatio, breakRatio, contribution,
                breakeven != null && breakeven <= r.productionQuantity(),
                profit.signum() >= 0
        );
    }

    private BigDecimal ratio(long numerator, long denominator) {
        if (denominator <= 0) return BigDecimal.ZERO;
        return BigDecimal.valueOf(numerator).divide(
                BigDecimal.valueOf(denominator), 4, RoundingMode.HALF_UP)
                .min(BigDecimal.ONE);
    }

    @Transactional(readOnly = true)
    public AxSalesPlanCalculation calculate(long projectId, long userId, AxSalesPlanRequest request) {
        checkOwner(projectId, userId, false);
        return compute(request); // DB에는 저장하지 않습니다.
    }

    @Transactional
    public AxSalesPlanResponse saveDraft(long projectId, long userId, AxSalesPlanRequest request) {
        checkOwner(projectId, userId, true);
        validate(request, false);
        // Recalculating or saving an unchanged confirmed plan must not revoke confirmation.
        List<Boolean> unchanged = jdbc.query("""
                SELECT unit_cost, production_quantity, expected_sales, unit_price,
                       shipping_cost, shipping_charged, fixed_cost, sales_fee_percent, status
                FROM ax_sales_plans WHERE ax_project_id = ? FOR UPDATE
                """, (rs, rowNum) -> "CONFIRMED".equals(rs.getString("status"))
                        && sameInputs(readInputs(rs), request), projectId);
        if (!unchanged.isEmpty() && unchanged.get(0)) return findSaved(projectId);
        jdbc.update("""
                INSERT INTO ax_sales_plans (
                    ax_project_id, unit_cost, production_quantity, expected_sales,
                    unit_price, shipping_cost, shipping_charged, fixed_cost,
                    sales_fee_percent, status, confirmed_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'DRAFT', NULL)
                ON DUPLICATE KEY UPDATE
                    unit_cost = VALUES(unit_cost),
                    production_quantity = VALUES(production_quantity),
                    expected_sales = VALUES(expected_sales),
                    unit_price = VALUES(unit_price),
                    shipping_cost = VALUES(shipping_cost),
                    shipping_charged = VALUES(shipping_charged),
                    fixed_cost = VALUES(fixed_cost),
                    sales_fee_percent = VALUES(sales_fee_percent),
                    status = 'DRAFT',
                    confirmed_at = NULL,
                    updated_at = CURRENT_TIMESTAMP(6)
                """, projectId, request.unitCost(), request.productionQuantity(),
                request.expectedSales(), request.unitPrice(), request.shippingCost(),
                request.shippingCharged(), request.fixedCost(), request.salesFeePercent());
        return findSaved(projectId);
    }

    @Transactional(readOnly = true)
    public AxSalesPlanResponse get(long projectId, long userId) {
        checkOwner(projectId, userId, false);
        Integer rows = jdbc.queryForObject(
                "SELECT COUNT(*) FROM ax_sales_plans WHERE ax_project_id = ?", Integer.class, projectId);
        return rows == null || rows == 0 ? null : findSaved(projectId);
    }

    @Transactional
    public AxSalesPlanResponse confirm(long projectId, long userId) {
        checkOwner(projectId, userId, true);
        // FOR UPDATE로 사용자 재클릭/동시 수정 시에도 일관된 행을 확인합니다.
        List<AxSalesPlanRequest> inputs = jdbc.query("""
                SELECT unit_cost, production_quantity, expected_sales, unit_price,
                       shipping_cost, shipping_charged, fixed_cost, sales_fee_percent
                FROM ax_sales_plans WHERE ax_project_id = ? FOR UPDATE
                """, (rs, rowNum) -> readInputs(rs), projectId);
        if (inputs.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "판매 정보를 먼저 저장해주세요.");
        }
        validate(inputs.get(0), true);
        jdbc.update("""
                UPDATE ax_sales_plans
                SET status = 'CONFIRMED', confirmed_at = COALESCE(confirmed_at, CURRENT_TIMESTAMP(6)),
                    updated_at = CURRENT_TIMESTAMP(6)
                WHERE ax_project_id = ? AND status <> 'CONFIRMED'
                """, projectId);
        return findSaved(projectId);
    }

    private boolean sameInputs(AxSalesPlanRequest a, AxSalesPlanRequest b) {
        return a.unitCost().equals(b.unitCost())
                && a.productionQuantity().equals(b.productionQuantity())
                && a.expectedSales().equals(b.expectedSales())
                && a.unitPrice().equals(b.unitPrice())
                && a.shippingCost().equals(b.shippingCost())
                && a.shippingCharged().equals(b.shippingCharged())
                && a.fixedCost().equals(b.fixedCost())
                && a.salesFeePercent().compareTo(b.salesFeePercent()) == 0;
    }

    private AxSalesPlanRequest readInputs(ResultSet rs) throws SQLException {
        return new AxSalesPlanRequest(
                rs.getLong("unit_cost"), rs.getInt("production_quantity"),
                rs.getInt("expected_sales"), rs.getLong("unit_price"),
                rs.getLong("shipping_cost"), rs.getLong("shipping_charged"),
                rs.getLong("fixed_cost"), rs.getBigDecimal("sales_fee_percent"));
    }

    private AxSalesPlanResponse findSaved(long projectId) {
        List<AxSalesPlanResponse> plans = jdbc.query("""
                SELECT ax_project_id, unit_cost, production_quantity, expected_sales, unit_price,
                       shipping_cost, shipping_charged, fixed_cost, sales_fee_percent,
                       status, created_at, updated_at, confirmed_at
                FROM ax_sales_plans WHERE ax_project_id = ?
                """, (rs, rowNum) -> {
            AxSalesPlanRequest inputs = readInputs(rs);
            var confirmedTs = rs.getTimestamp("confirmed_at");
            LocalDateTime confirmedAt = confirmedTs == null ? null : confirmedTs.toLocalDateTime();
            return new AxSalesPlanResponse(
                    rs.getLong("ax_project_id"), rs.getString("status"), inputs,
                    compute(inputs),
                    rs.getTimestamp("created_at").toLocalDateTime(),
                    rs.getTimestamp("updated_at").toLocalDateTime(),
                    confirmedAt);
        }, projectId);
        if (plans.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "저장된 판매 계획이 없습니다.");
        }
        return plans.get(0);
    }
}
