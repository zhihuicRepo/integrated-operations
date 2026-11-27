-- 源自 02_数据库设计与建表SQL.md，已展开 /* COMMON */
CREATE TABLE sys_dept (
  id BIGINT PRIMARY KEY,
  parent_id BIGINT NOT NULL DEFAULT 0,
  ancestors VARCHAR(500) NOT NULL DEFAULT '' COMMENT '祖级路径 0,1,2',
  name VARCHAR(64) NOT NULL,
  leader_id BIGINT NULL,
  sort INT NOT NULL DEFAULT 0,
  status VARCHAR(16) NOT NULL DEFAULT 'ENABLED',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_sys_dept_parent (parent_id)
) COMMENT '部门';

CREATE TABLE sys_role (
  id BIGINT PRIMARY KEY,
  code VARCHAR(32) NOT NULL,
  name VARCHAR(64) NOT NULL,
  data_scope VARCHAR(16) NOT NULL DEFAULT 'CUSTOMER' COMMENT 'ALL/REGION/CUSTOMER',
  remark VARCHAR(255) NULL,
  builtin TINYINT NOT NULL DEFAULT 0,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_sys_role_code (code)
) COMMENT '角色';

CREATE TABLE sys_menu (
  id BIGINT PRIMARY KEY,
  parent_id BIGINT NOT NULL DEFAULT 0,
  name VARCHAR(64) NOT NULL,
  type VARCHAR(16) NOT NULL COMMENT 'DIR/MENU/BUTTON',
  path VARCHAR(128) NULL COMMENT '前端路由',
  perms VARCHAR(128) NULL COMMENT '权限标识 如 change:release:approve',
  icon VARCHAR(64) NULL,
  sort INT NOT NULL DEFAULT 0,
  visible TINYINT NOT NULL DEFAULT 1,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_sys_menu_parent (parent_id)
) COMMENT '菜单权限';

CREATE TABLE sys_role_menu (
  role_id BIGINT NOT NULL,
  menu_id BIGINT NOT NULL,
  PRIMARY KEY (role_id, menu_id)
) COMMENT '角色菜单';

CREATE TABLE sys_user (
  id BIGINT PRIMARY KEY,
  username VARCHAR(64) NOT NULL,
  password VARCHAR(100) NOT NULL COMMENT 'BCrypt',
  real_name VARCHAR(64) NOT NULL,
  phone VARCHAR(20) NULL,
  email VARCHAR(128) NULL,
  dept_id BIGINT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'ENABLED' COMMENT 'ENABLED/DISABLED/LOCKED',
  last_login_at DATETIME NULL,
  pwd_updated_at DATETIME NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_sys_user_username (username),
  KEY idx_sys_user_dept (dept_id)
) COMMENT '账号';

CREATE TABLE sys_user_role (
  user_id BIGINT NOT NULL,
  role_id BIGINT NOT NULL,
  PRIMARY KEY (user_id, role_id)
) COMMENT '用户角色';

CREATE TABLE sys_user_scope (
  id BIGINT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  scope_type VARCHAR(16) NOT NULL COMMENT 'REGION/CUSTOMER/APP',
  scope_value VARCHAR(64) NOT NULL COMMENT '区域编码/客户ID/应用编码',
  UNIQUE KEY uk_sys_user_scope (user_id, scope_type, scope_value)
) COMMENT '用户数据范围(负责区域/指定客户/负责应用)';

CREATE TABLE sys_dict (
  id BIGINT PRIMARY KEY,
  dict_type VARCHAR(64) NOT NULL,
  dict_code VARCHAR(32) NOT NULL,
  dict_label VARCHAR(64) NOT NULL,
  css_class VARCHAR(32) NULL COMMENT '前端标签色',
  sort INT NOT NULL DEFAULT 0,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_sys_dict (dict_type, dict_code)
) COMMENT '字典';

CREATE TABLE sys_audit_log (
  id BIGINT PRIMARY KEY,
  customer_id BIGINT NOT NULL DEFAULT 0,
  user_id BIGINT NULL,
  username VARCHAR(64) NULL,
  module VARCHAR(64) NOT NULL,
  action VARCHAR(64) NOT NULL,
  target VARCHAR(255) NULL,
  request_uri VARCHAR(255) NULL,
  request_body TEXT NULL COMMENT '脱敏后',
  ip VARCHAR(64) NULL,
  result VARCHAR(16) NOT NULL COMMENT 'SUCCESS/FAIL',
  error_msg VARCHAR(500) NULL,
  cost_ms INT NULL,
  trace_id VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit_time (created_at),
  KEY idx_audit_user (user_id, created_at),
  KEY idx_audit_module (module, created_at)
) COMMENT '审计日志(按月分区或定期归档到ES)';

CREATE TABLE sys_export_task (
  id BIGINT PRIMARY KEY,
  biz_type VARCHAR(64) NOT NULL COMMENT 'AUDIT_LOG/USER/INCIDENT...',
  params JSON NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING/RUNNING/DONE/FAILED',
  file_id BIGINT NULL,
  row_count INT NULL,
  error_msg VARCHAR(500) NULL,
  finished_at DATETIME NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_export_user (created_by, created_at)
) COMMENT '批量导出任务';


CREATE TABLE customer (
  id BIGINT PRIMARY KEY,
  code VARCHAR(32) NOT NULL,
  name VARCHAR(128) NOT NULL,
  region VARCHAR(32) NOT NULL COMMENT '华东/华南/西南...',
  industry VARCHAR(32) NULL,
  level VARCHAR(16) NOT NULL DEFAULT 'STANDARD' COMMENT 'VIP/STANDARD',
  pm_user_id BIGINT NULL COMMENT '区域PM',
  delivery_leader_id BIGINT NULL,
  contact_name VARCHAR(64) NULL,
  contact_phone VARCHAR(20) NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE',
  created_by BIGINT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by BIGINT NULL, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted TINYINT NOT NULL DEFAULT 0, version INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_customer_code (code),
  KEY idx_customer_region (region)
) COMMENT '客户(租户本身, 无customer_id)';

CREATE TABLE customer_contract (
  id BIGINT PRIMARY KEY,
  contract_no VARCHAR(64) NOT NULL,
  service_scope VARCHAR(500) NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  amount DECIMAL(14,2) NULL,
  file_id BIGINT NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_contract_no (contract_no)
) COMMENT '服务合同';

CREATE TABLE customer_sla (
  id BIGINT PRIMARY KEY,
  priority VARCHAR(8) NOT NULL COMMENT 'P1-P4',
  response_minutes INT NOT NULL,
  resolve_minutes INT NOT NULL,
  availability_target DECIMAL(6,3) NULL COMMENT '99.950',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_sla (customer_id, priority)
) COMMENT 'SLA 定义';


CREATE TABLE ci_asset (
  id BIGINT PRIMARY KEY,
  ci_code VARCHAR(64) NOT NULL,
  name VARCHAR(128) NOT NULL,
  ci_type VARCHAR(32) NOT NULL COMMENT 'HOST/DB/MIDDLEWARE/NETWORK/APP/K8S',
  app_code VARCHAR(64) NULL COMMENT '所属应用',
  ip VARCHAR(64) NULL,
  env VARCHAR(16) NOT NULL DEFAULT 'PROD',
  os VARCHAR(64) NULL,
  spec JSON NULL COMMENT 'CPU/内存/磁盘等',
  owner_id BIGINT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'RUNNING',
  source VARCHAR(16) NOT NULL DEFAULT 'MANUAL' COMMENT 'MANUAL/AUTO',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_ci_code (ci_code),
  KEY idx_ci_customer_type (customer_id, ci_type),
  KEY idx_ci_ip (ip)
) COMMENT '配置项资产';

CREATE TABLE ci_relation (
  id BIGINT PRIMARY KEY,
  src_ci_id BIGINT NOT NULL,
  dst_ci_id BIGINT NOT NULL,
  rel_type VARCHAR(32) NOT NULL COMMENT 'DEPENDS_ON/RUNS_ON/CONNECTS',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_ci_rel (src_ci_id, dst_ci_id, rel_type)
) COMMENT '资产关系';

CREATE TABLE ci_collector (
  id BIGINT PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  collector_type VARCHAR(32) NOT NULL COMMENT 'AGENT/SNMP/K8S_API/CLOUD_API',
  endpoint VARCHAR(255) NULL,
  cron VARCHAR(64) NULL,
  last_run_at DATETIME NULL,
  last_result VARCHAR(16) NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_collector_customer (customer_id)
) COMMENT '自动采集配置';


CREATE TABLE insp_template (
  id BIGINT PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  ci_type VARCHAR(32) NOT NULL,
  items JSON NOT NULL COMMENT '[{code,name,threshold,script}]',
  cron VARCHAR(64) NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_insp_tpl_customer (customer_id)
) COMMENT '巡检模板';

CREATE TABLE insp_task (
  id BIGINT PRIMARY KEY,
  task_no VARCHAR(32) NOT NULL,
  template_id BIGINT NOT NULL,
  target_ci_ids JSON NOT NULL,
  executor_id BIGINT NULL,
  plan_time DATETIME NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING/RUNNING/DONE/FAILED',
  finished_at DATETIME NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_insp_task_no (task_no),
  KEY idx_insp_task_customer (customer_id, status)
) COMMENT '巡检任务';

CREATE TABLE insp_report (
  id BIGINT PRIMARY KEY,
  task_id BIGINT NOT NULL,
  total_items INT NOT NULL DEFAULT 0,
  abnormal_items INT NOT NULL DEFAULT 0,
  score INT NULL,
  summary TEXT NULL,
  file_id BIGINT NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_insp_report_task (task_id)
) COMMENT '巡检报告';

CREATE TABLE insp_finding (
  id BIGINT PRIMARY KEY,
  report_id BIGINT NOT NULL,
  ci_id BIGINT NOT NULL,
  item_code VARCHAR(64) NOT NULL,
  level VARCHAR(16) NOT NULL COMMENT 'INFO/WARN/CRITICAL',
  actual_value VARCHAR(128) NULL,
  suggestion VARCHAR(500) NULL,
  rectify_status VARCHAR(16) NOT NULL DEFAULT 'OPEN',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_finding_report (report_id)
) COMMENT '巡检发现项';

CREATE TABLE screen_layout (
  id BIGINT PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  layout JSON NOT NULL COMMENT '组件布局',
  refresh_seconds INT NOT NULL DEFAULT 30,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_screen_customer (customer_id)
) COMMENT '监控大屏布局';


CREATE TABLE chg_release (
  id BIGINT PRIMARY KEY,
  release_no VARCHAR(32) NOT NULL,
  title VARCHAR(200) NOT NULL,
  app_code VARCHAR(64) NOT NULL,
  version_no VARCHAR(64) NOT NULL,
  artifact_id BIGINT NULL COMMENT '关联 dev_artifact',
  risk_level VARCHAR(16) NOT NULL DEFAULT 'MEDIUM',
  plan_start DATETIME NOT NULL,
  plan_end DATETIME NOT NULL,
  rollback_plan TEXT NULL,
  applicant_id BIGINT NOT NULL,
  process_instance_id VARCHAR(64) NULL COMMENT 'Flowable 实例',
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT' COMMENT 'DRAFT/APPROVING/APPROVED/RELEASING/DONE/ROLLBACK/REJECTED',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_release_no (release_no),
  KEY idx_release_customer (customer_id, status),
  KEY idx_release_plan (plan_start)
) COMMENT '发布单';

CREATE TABLE chg_release_stage (
  id BIGINT PRIMARY KEY,
  release_id BIGINT NOT NULL,
  stage_name VARCHAR(64) NOT NULL,
  seq INT NOT NULL,
  operator_id BIGINT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'PENDING',
  started_at DATETIME NULL,
  finished_at DATETIME NULL,
  remark VARCHAR(500) NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_rstage_release (release_id, seq)
) COMMENT '发布步骤';

CREATE TABLE chg_config (
  id BIGINT PRIMARY KEY,
  ci_id BIGINT NOT NULL,
  config_key VARCHAR(128) NOT NULL,
  config_value TEXT NULL,
  change_reason VARCHAR(500) NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'APPLIED',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_cfg_ci (ci_id, config_key)
) COMMENT '配置变更记录';

CREATE TABLE chg_baseline (
  id BIGINT PRIMARY KEY,
  ci_type VARCHAR(32) NOT NULL,
  name VARCHAR(128) NOT NULL,
  rules JSON NOT NULL,
  last_check_at DATETIME NULL,
  drift_count INT NOT NULL DEFAULT 0,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_baseline_customer (customer_id)
) COMMENT '配置基线';

CREATE TABLE chg_patch (
  id BIGINT PRIMARY KEY,
  patch_no VARCHAR(64) NOT NULL,
  title VARCHAR(200) NOT NULL,
  severity VARCHAR(16) NOT NULL COMMENT 'CRITICAL/HIGH/MEDIUM/LOW',
  cve_ids VARCHAR(500) NULL,
  plan_time DATETIME NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'PENDING',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_patch_customer (customer_id, status)
) COMMENT '补丁计划';

CREATE TABLE chg_patch_host (
  id BIGINT PRIMARY KEY,
  patch_id BIGINT NOT NULL,
  ci_id BIGINT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING/DONE/FAILED/SKIPPED',
  executed_at DATETIME NULL,
  log TEXT NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_patch_host (patch_id, ci_id)
) COMMENT '补丁主机明细';


CREATE TABLE alm_event (
  id BIGINT PRIMARY KEY,
  fingerprint VARCHAR(64) NOT NULL COMMENT '去重指纹',
  source VARCHAR(32) NOT NULL COMMENT 'PROMETHEUS/ZABBIX/SKYWALKING/CUSTOM',
  ci_id BIGINT NULL,
  title VARCHAR(255) NOT NULL,
  level VARCHAR(8) NOT NULL COMMENT 'P1-P4',
  content TEXT NULL,
  occur_count INT NOT NULL DEFAULT 1,
  first_at DATETIME NOT NULL,
  last_at DATETIME NOT NULL,
  ticket_id BIGINT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'FIRING' COMMENT 'FIRING/ACKED/RESOLVED/SUPPRESSED',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_alm_fp (fingerprint, status),
  KEY idx_alm_customer (customer_id, last_at)
) COMMENT '告警事件';

CREATE TABLE inc_ticket (
  id BIGINT PRIMARY KEY,
  ticket_no VARCHAR(32) NOT NULL,
  title VARCHAR(255) NOT NULL,
  priority VARCHAR(8) NOT NULL,
  app_code VARCHAR(64) NULL,
  source VARCHAR(16) NOT NULL COMMENT 'ALERT/CUSTOMER/MANUAL',
  assignee_id BIGINT NULL,
  assign_mode VARCHAR(16) NULL COMMENT 'AUTO_DUTY/MANUAL',
  escalated_to_l2 TINYINT NOT NULL DEFAULT 0,
  response_deadline DATETIME NULL,
  resolve_deadline DATETIME NULL,
  responded_at DATETIME NULL,
  resolved_at DATETIME NULL,
  root_cause TEXT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'NEW' COMMENT 'NEW/ASSIGNED/PROCESSING/RESOLVED/CLOSED',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_ticket_no (ticket_no),
  KEY idx_ticket_customer (customer_id, status),
  KEY idx_ticket_assignee (assignee_id, status)
) COMMENT '故障工单';

CREATE TABLE inc_step (
  id BIGINT PRIMARY KEY,
  ticket_id BIGINT NOT NULL,
  action VARCHAR(32) NOT NULL COMMENT 'ASSIGN/ACCEPT/COMMENT/ESCALATE/RESOLVE/CLOSE',
  operator_id BIGINT NOT NULL,
  content VARCHAR(1000) NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_step_ticket (ticket_id, created_at)
) COMMENT '工单处理记录';

CREATE TABLE emg_plan (
  id BIGINT PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  scenario VARCHAR(64) NOT NULL,
  steps JSON NOT NULL,
  last_drill_at DATETIME NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_emg_plan_customer (customer_id)
) COMMENT '应急预案';

CREATE TABLE emg_timeline (
  id BIGINT PRIMARY KEY,
  ticket_id BIGINT NOT NULL,
  plan_id BIGINT NULL,
  event_time DATETIME NOT NULL,
  content VARCHAR(1000) NOT NULL,
  operator_id BIGINT NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_emg_tl_ticket (ticket_id, event_time)
) COMMENT '应急指挥时间线';

CREATE TABLE dr_system (
  id BIGINT PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  primary_site VARCHAR(64) NOT NULL,
  standby_site VARCHAR(64) NOT NULL,
  rpo_minutes INT NULL,
  rto_minutes INT NULL,
  active_site VARCHAR(64) NOT NULL,
  sync_status VARCHAR(16) NOT NULL DEFAULT 'NORMAL',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_dr_customer (customer_id)
) COMMENT '容灾系统';

CREATE TABLE dr_switch_record (
  id BIGINT PRIMARY KEY,
  dr_system_id BIGINT NOT NULL,
  switch_type VARCHAR(16) NOT NULL COMMENT 'DRILL/REAL/BACK',
  from_site VARCHAR(64) NOT NULL,
  to_site VARCHAR(64) NOT NULL,
  started_at DATETIME NOT NULL,
  finished_at DATETIME NULL,
  result VARCHAR(16) NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_drsw_sys (dr_system_id)
) COMMENT '容灾切换记录';

CREATE TABLE inc_postmortem (
  id BIGINT PRIMARY KEY,
  ticket_id BIGINT NOT NULL,
  title VARCHAR(255) NOT NULL,
  impact TEXT NULL,
  timeline TEXT NULL,
  root_cause TEXT NULL,
  lessons TEXT NULL,
  owner_id BIGINT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT' COMMENT 'DRAFT/REVIEWING/PUBLISHED',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_pm_ticket (ticket_id)
) COMMENT '故障复盘';

CREATE TABLE inc_postmortem_action (
  id BIGINT PRIMARY KEY,
  postmortem_id BIGINT NOT NULL,
  content VARCHAR(500) NOT NULL,
  owner_id BIGINT NULL,
  due_date DATE NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'OPEN',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_pma_pm (postmortem_id)
) COMMENT '复盘改进项';


CREATE TABLE itsm_request (
  id BIGINT PRIMARY KEY,
  request_no VARCHAR(32) NOT NULL,
  category VARCHAR(32) NOT NULL COMMENT '账号/权限/资源/咨询...',
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  requester_id BIGINT NOT NULL,
  assignee_id BIGINT NULL,
  priority VARCHAR(8) NOT NULL DEFAULT 'P3',
  satisfaction TINYINT NULL COMMENT '1-5',
  status VARCHAR(16) NOT NULL DEFAULT 'SUBMITTED',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_req_no (request_no),
  KEY idx_req_customer (customer_id, status)
) COMMENT '服务请求';

CREATE TABLE itsm_delivery (
  id BIGINT PRIMARY KEY,
  project_name VARCHAR(128) NOT NULL,
  milestone VARCHAR(128) NOT NULL,
  leader_id BIGINT NULL,
  plan_date DATE NULL,
  actual_date DATE NULL,
  progress INT NOT NULL DEFAULT 0,
  status VARCHAR(16) NOT NULL DEFAULT 'ONGOING',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_delivery_customer (customer_id)
) COMMENT '交付管理';

CREATE TABLE duty_config (
  id BIGINT PRIMARY KEY,
  rotation_mode VARCHAR(16) NOT NULL DEFAULT 'BY_SHIFT' COMMENT 'BY_SHIFT/BY_DAY/BY_WEEK',
  start_date DATE NOT NULL,
  auto_assign TINYINT NOT NULL DEFAULT 1 COMMENT '告警自动派单给当班',
  block_non_duty TINYINT NOT NULL DEFAULT 1 COMMENT '非值班人员不接单',
  handover_required TINYINT NOT NULL DEFAULT 1,
  escalate_minutes INT NOT NULL DEFAULT 15 COMMENT '未响应升级分钟',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_duty_cfg (customer_id)
) COMMENT '值班规则(customer_id=0 为全局)';

CREATE TABLE duty_slot (
  id BIGINT PRIMARY KEY,
  config_id BIGINT NOT NULL,
  name VARCHAR(32) NOT NULL COMMENT '白班/夜班',
  start_time TIME NOT NULL,
  end_time TIME NOT NULL COMMENT '小于start表示跨天',
  seq INT NOT NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_slot_cfg (config_id)
) COMMENT '班次';

CREATE TABLE duty_pool (
  id BIGINT PRIMARY KEY,
  config_id BIGINT NOT NULL,
  pool_type VARCHAR(16) NOT NULL COMMENT 'PRIMARY/BACKUP',
  user_id BIGINT NOT NULL,
  seq INT NOT NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_pool (config_id, pool_type, user_id)
) COMMENT '值班人员池';

CREATE TABLE duty_override (
  id BIGINT PRIMARY KEY,
  config_id BIGINT NOT NULL,
  duty_date DATE NOT NULL,
  slot_id BIGINT NOT NULL,
  primary_user_id BIGINT NULL,
  backup_user_id BIGINT NULL,
  reason VARCHAR(255) NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_override (config_id, duty_date, slot_id)
) COMMENT '临时调班';

CREATE TABLE duty_handover (
  id BIGINT PRIMARY KEY,
  duty_date DATE NOT NULL,
  slot_id BIGINT NOT NULL,
  from_user_id BIGINT NOT NULL,
  to_user_id BIGINT NOT NULL,
  pending_tickets JSON NULL,
  notes TEXT NOT NULL,
  confirmed_at DATETIME NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_handover_date (duty_date)
) COMMENT '交接班记录';


CREATE TABLE cap_metric_daily (
  id BIGINT PRIMARY KEY,
  ci_id BIGINT NOT NULL,
  stat_date DATE NOT NULL,
  cpu_avg DECIMAL(5,2), cpu_max DECIMAL(5,2),
  mem_avg DECIMAL(5,2), mem_max DECIMAL(5,2),
  disk_used_pct DECIMAL(5,2),
  forecast_full_days INT NULL COMMENT '预测磁盘满天数',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_cap (ci_id, stat_date),
  KEY idx_cap_customer (customer_id, stat_date)
) COMMENT '容量日统计';

CREATE TABLE health_score (
  id BIGINT PRIMARY KEY,
  app_code VARCHAR(64) NOT NULL,
  stat_date DATE NOT NULL,
  score INT NOT NULL,
  dimensions JSON NOT NULL COMMENT '{availability,performance,capacity,security}',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_health (customer_id, app_code, stat_date)
) COMMENT '健康度评分';

CREATE TABLE rpt_monthly (
  id BIGINT PRIMARY KEY,
  month CHAR(7) NOT NULL COMMENT '2026-11',
  sla_rate DECIMAL(6,3) NULL,
  ticket_count INT NULL,
  change_count INT NULL,
  content JSON NULL,
  file_id BIGINT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'GENERATED',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_rpt (customer_id, month)
) COMMENT '月度运营报告';


CREATE TABLE dev_artifact (
  id BIGINT PRIMARY KEY,
  app_code VARCHAR(64) NOT NULL,
  version_no VARCHAR(64) NOT NULL,
  artifact_type VARCHAR(16) NOT NULL COMMENT 'JAR/IMAGE/HELM',
  repo_url VARCHAR(255) NULL,
  digest VARCHAR(128) NULL,
  scan_result VARCHAR(16) NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'UPLOADED',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_artifact (app_code, version_no, artifact_type)
) COMMENT '制品';

CREATE TABLE dev_pipeline_run (
  id BIGINT PRIMARY KEY,
  run_no VARCHAR(32) NOT NULL,
  artifact_id BIGINT NOT NULL,
  current_stage VARCHAR(32) NOT NULL COMMENT '8阶段: UPLOAD/SCAN/DEPLOY_TEST/AUTO_TEST/ACCEPT/APPROVE/RELEASE/VERIFY',
  trigger_by BIGINT NULL,
  external_id VARCHAR(64) NULL COMMENT 'Jenkins/ArgoCD 执行ID',
  status VARCHAR(16) NOT NULL DEFAULT 'RUNNING',
  finished_at DATETIME NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_run_no (run_no),
  KEY idx_run_customer (customer_id, status)
) COMMENT '流水线执行';

CREATE TABLE dev_stage_log (
  id BIGINT PRIMARY KEY,
  run_id BIGINT NOT NULL,
  stage VARCHAR(32) NOT NULL,
  status VARCHAR(16) NOT NULL,
  started_at DATETIME NULL,
  finished_at DATETIME NULL,
  log_url VARCHAR(255) NULL,
  message VARCHAR(1000) NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_stage_run (run_id)
) COMMENT '流水线阶段日志';

CREATE TABLE dev_chart_version (
  id BIGINT PRIMARY KEY,
  chart_name VARCHAR(64) NOT NULL,
  chart_version VARCHAR(32) NOT NULL,
  app_version VARCHAR(64) NULL,
  values_yaml TEXT NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_chart (chart_name, chart_version)
) COMMENT 'Helm Chart 版本';

CREATE TABLE dev_gov_task (
  id BIGINT PRIMARY KEY,
  app_code VARCHAR(64) NOT NULL,
  gov_type VARCHAR(32) NOT NULL COMMENT 'SLOW_SQL/VULN/CODE_SMELL/ARCH',
  title VARCHAR(255) NOT NULL,
  owner_id BIGINT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'OPEN',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_gov_app (customer_id, app_code)
) COMMENT '研发治理任务';

CREATE TABLE obs_target (
  id BIGINT PRIMARY KEY,
  app_code VARCHAR(64) NOT NULL,
  signal_type VARCHAR(16) NOT NULL COMMENT 'METRIC/TRACE/LOG/EVENT',
  datasource VARCHAR(32) NOT NULL COMMENT 'PROMETHEUS/SKYWALKING/ES',
  endpoint VARCHAR(255) NOT NULL,
  query_tpl TEXT NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_obs_app (customer_id, app_code)
) COMMENT '可观测数据源接入';

CREATE TABLE obs_event (
  id BIGINT PRIMARY KEY,
  app_code VARCHAR(64) NOT NULL,
  event_type VARCHAR(32) NOT NULL COMMENT 'DEPLOY/SCALE/CONFIG/RESTART',
  content VARCHAR(1000) NOT NULL,
  event_time DATETIME NOT NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_obs_event (customer_id, app_code, event_time)
) COMMENT '变更事件(与指标叠加展示)';


CREATE TABLE ntf_template (
  id BIGINT PRIMARY KEY,
  code VARCHAR(64) NOT NULL,
  channel VARCHAR(16) NOT NULL COMMENT 'SMS/EMAIL/DINGTALK/WECOM/SITE',
  title VARCHAR(255) NULL,
  content TEXT NOT NULL COMMENT '支持 ${var} 占位',
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_ntf_tpl (code, channel)
) COMMENT '通知模板';

CREATE TABLE ntf_record (
  id BIGINT PRIMARY KEY,
  template_code VARCHAR(64) NOT NULL,
  channel VARCHAR(16) NOT NULL,
  receiver VARCHAR(128) NOT NULL,
  content TEXT NOT NULL,
  biz_type VARCHAR(32) NULL,
  biz_id BIGINT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING/SENT/FAILED/READ',
  retry_count INT NOT NULL DEFAULT 0,
  sent_at DATETIME NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  KEY idx_ntf_receiver (receiver, status),
  KEY idx_ntf_biz (biz_type, biz_id)
) COMMENT '通知记录';

CREATE TABLE file_object (
  id BIGINT PRIMARY KEY,
  bucket VARCHAR(64) NOT NULL,
  object_key VARCHAR(255) NOT NULL,
  origin_name VARCHAR(255) NOT NULL,
  content_type VARCHAR(128) NULL,
  size_bytes BIGINT NOT NULL,
  md5 CHAR(32) NULL,
  biz_type VARCHAR(32) NULL,
    customer_id BIGINT NOT NULL DEFAULT 0 COMMENT '客户ID',
  created_by  BIGINT NULL COMMENT '创建人',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by  BIGINT NULL COMMENT '修改人',
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted     TINYINT NOT NULL DEFAULT 0,
  version     INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_file_obj (bucket, object_key)
) COMMENT '文件对象(MinIO)';

