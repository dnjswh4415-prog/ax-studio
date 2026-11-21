-- JDBC 기반 제작·배송 계획은 JPA ddl-auto로 생성되지 않으므로 시작 시 명시적으로 적용합니다.
CREATE TABLE IF NOT EXISTS ax_shipping_plans (
  ax_project_id BIGINT NOT NULL PRIMARY KEY,
  production_method VARCHAR(30) NOT NULL,
  production_start_date DATE NOT NULL,
  daily_capacity INT NOT NULL,
  buffer_days INT NOT NULL,
  packing_days INT NOT NULL,
  sample_quantity INT NOT NULL,
  defect_quantity INT NOT NULL,
  sales_quantity_snapshot INT NOT NULL,
  sales_expected_snapshot INT NOT NULL,
  sales_shipping_cost_snapshot BIGINT NOT NULL,
  sales_updated_at_snapshot DATETIME(6) NOT NULL,
  status VARCHAR(30) NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  confirmed_at DATETIME(6) NULL,
  CONSTRAINT fk_ax_shipping_plans_project FOREIGN KEY (ax_project_id) REFERENCES ax_projects(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
