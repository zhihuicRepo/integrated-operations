# 03 数据库初始化 SQL

> 执行顺序：① 建库 → ② 各库建表（02 分册，已展开 COMMON）→ ③ 本分册初始化数据 → ④ Nacos / XXL-JOB 官方脚本。
> 推荐用 Flyway 管理：`V1__schema.sql`、`V2__init_data.sql`，各服务启动时自动迁移本库。
> 演示账号密码统一为 `Ops@2026`，下文 BCrypt 值为占位，请上线前用 `BCryptPasswordEncoder` 重新生成并强制首次登录改密。

## 1. 建库与账号

```sql
CREATE DATABASE IF NOT EXISTS ops_system      DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS ops_customer    DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS ops_cmdb        DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS ops_maintenance DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS ops_change      DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS ops_incident    DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS ops_itsm        DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS ops_optimize    DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS ops_workflow    DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS ops_notify      DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS ops_devops      DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS xxl_job         DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS nacos_config    DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- 应用账号：每个服务仅授权自己的库（生产环境按服务拆分账号）
CREATE USER IF NOT EXISTS 'ops_app'@'%' IDENTIFIED BY '${DB_APP_PASSWORD}';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES ON `ops\_%`.* TO 'ops_app'@'%';
GRANT ALL PRIVILEGES ON xxl_job.* TO 'ops_app'@'%';
GRANT ALL PRIVILEGES ON nacos_config.* TO 'ops_app'@'%';
FLUSH PRIVILEGES;
```

## 2. ops_system 初始化

### 2.1 部门
```sql
USE ops_system;
INSERT INTO sys_dept (id, parent_id, ancestors, name, sort) VALUES
(100, 0,   '0',       '运维服务中心', 1),
(101, 100, '0,100',   '一线运维组',   1),
(102, 100, '0,100',   '二线运维组',   2),
(103, 100, '0,100',   '交付管理部',   3),
(104, 100, '0,100',   '区域服务部',   4),
(105, 100, '0,100',   '平台管理组',   5),
(106, 0,   '0',       '产研中心',     2),
(107, 0,   '0',       '客户单位',     3);
```

### 2.2 角色（与原型 7 角色一致）
```sql
INSERT INTO sys_role (id, code, name, data_scope, builtin, remark) VALUES
(1, 'L1_ENGINEER',     'L1运维工程师', 'CUSTOMER', 1, '一线值班、告警响应、日常巡检'),
(2, 'L2_ENGINEER',     'L2运维工程师', 'CUSTOMER', 1, '疑难故障、变更实施、复盘'),
(3, 'DELIVERY_LEADER', '交付Leader',   'CUSTOMER', 1, '交付进度、发布审批'),
(4, 'REGION_PM',       '区域PM',       'REGION',   1, '负责区域客户的服务质量'),
(5, 'CUSTOMER',        '客户',         'CUSTOMER', 1, '仅查看本单位数据、提交服务请求'),
(6, 'DEVELOPER',       '项目开发',     'CUSTOMER', 1, '产研平台、负责应用的可观测'),
(7, 'ADMIN',           '管理员',       'ALL',      1, '系统配置与全部数据');
```

### 2.3 菜单（path 与原型前端路由一致）
```sql
INSERT INTO sys_menu (id, parent_id, name, type, path, perms, icon, sort) VALUES
(1000, 0,    '工作台',     'MENU', '/',                         'workbench:view',     'LayoutDashboard', 1),
(2000, 0,    '日常维护',   'DIR',  NULL,                        NULL,                 'Wrench',          2),
(2001, 2000, '资产管理',   'MENU', '/maintenance/assets',       'cmdb:asset:list',    NULL, 1),
(2002, 2000, '巡检管理',   'MENU', '/maintenance/inspection',   'insp:task:list',     NULL, 2),
(2003, 2000, '监控大屏',   'MENU', '/maintenance/monitor',      'screen:view',        NULL, 3),
(3000, 0,    '变更发布',   'DIR',  NULL,                        NULL,                 'GitBranch',       3),
(3001, 3000, '发布管理',   'MENU', '/change/release',           'change:release:list',NULL, 1),
(3002, 3000, '配置管理',   'MENU', '/change/config',            'change:config:list', NULL, 2),
(3003, 3000, '补丁管理',   'MENU', '/change/patch',             'change:patch:list',  NULL, 3),
(3004, 3000, '变更日历',   'MENU', '/change/calendar',          'change:calendar',    NULL, 4),
(4000, 0,    '故障应急',   'DIR',  NULL,                        NULL,                 'Siren',           4),
(4001, 4000, '告警中心',   'MENU', '/incident/alerts',          'alert:list',         NULL, 1),
(4002, 4000, '故障工单',   'MENU', '/incident/tickets',         'incident:list',      NULL, 2),
(4003, 4000, '应急指挥',   'MENU', '/incident/emergency',       'emergency:view',     NULL, 3),
(4004, 4000, '容灾切换',   'MENU', '/incident/dr',              'dr:view',            NULL, 4),
(4005, 4000, '故障复盘',   'MENU', '/incident/postmortem',      'postmortem:list',    NULL, 5),
(5000, 0,    '服务响应',   'DIR',  NULL,                        NULL,                 'Headset',         5),
(5001, 5000, '服务请求',   'MENU', '/service/requests',         'itsm:request:list',  NULL, 1),
(5002, 5000, '值班排班',   'MENU', '/service/duty',             'duty:view',          NULL, 2),
(5003, 5000, '交付管理',   'MENU', '/service/delivery',         'itsm:delivery:list', NULL, 3),
(6000, 0,    '优化提升',   'DIR',  NULL,                        NULL,                 'TrendingUp',      6),
(6001, 6000, '容量分析',   'MENU', '/optimize/capacity',        'optimize:capacity',  NULL, 1),
(6002, 6000, '健康评估',   'MENU', '/optimize/health',          'optimize:health',    NULL, 2),
(6003, 6000, '运营报告',   'MENU', '/optimize/report',          'optimize:report',    NULL, 3),
(7000, 0,    '产研平台',   'DIR',  NULL,                        NULL,                 'Code2',           7),
(7001, 7000, '制品发布',   'MENU', '/devops/pipeline',          'devops:pipeline',    NULL, 1),
(7002, 7000, '可观测中心', 'MENU', '/devops/observability',     'obs:view',           NULL, 2),
(8000, 0,    '系统管理',   'DIR',  NULL,                        NULL,                 'Settings',        8),
(8001, 8000, '部门管理',   'MENU', '/system/depts',             'system:dept:list',   NULL, 1),
(8002, 8000, '角色管理',   'MENU', '/system/roles',             'system:role:list',   NULL, 2),
(8003, 8000, '账号管理',   'MENU', '/system/users',             'system:user:list',   NULL, 3),
(8004, 8000, '日志审计',   'MENU', '/system/audit',             'system:audit:list',  NULL, 4),
(8005, 8000, '技术架构',   'MENU', '/system/architecture',      'system:arch:view',   NULL, 5),
-- 关键按钮权限
(3101, 3001, '发布审批',   'BUTTON', NULL, 'change:release:approve', NULL, 1),
(4101, 4002, '升级L2',     'BUTTON', NULL, 'incident:escalate',      NULL, 1),
(5101, 5002, '编辑值班规则','BUTTON', NULL, 'duty:config:edit',       NULL, 1),
(8101, 8004, '批量导出',   'BUTTON', NULL, 'system:audit:export',    NULL, 1);
```
> 若前端路由在开发中调整，以原型 `src` 中导航配置为准同步本表。

### 2.4 角色授权
```sql
-- 管理员：全部
INSERT INTO sys_role_menu (role_id, menu_id) SELECT 7, id FROM sys_menu;
-- L1：工作台/日常维护/故障应急(除容灾)/服务响应
INSERT INTO sys_role_menu SELECT 1, id FROM sys_menu WHERE id IN
 (1000,2000,2001,2002,2003,4000,4001,4002,4003,4005,5000,5001,5002,4101);
-- L2：L1 + 变更发布 + 容灾 + 优化
INSERT INTO sys_role_menu SELECT 2, id FROM sys_menu WHERE id IN
 (1000,2000,2001,2002,2003,3000,3001,3002,3003,3004,4000,4001,4002,4003,4004,4005,5000,5001,5002,6000,6001,6002);
-- 交付Leader
INSERT INTO sys_role_menu SELECT 3, id FROM sys_menu WHERE id IN
 (1000,3000,3001,3004,3101,4000,4002,4005,5000,5001,5002,5003,5101,6000,6003,7000,7001);
-- 区域PM
INSERT INTO sys_role_menu SELECT 4, id FROM sys_menu WHERE id IN
 (1000,3000,3004,4000,4002,4005,5000,5001,5003,6000,6001,6002,6003);
-- 客户
INSERT INTO sys_role_menu SELECT 5, id FROM sys_menu WHERE id IN
 (1000,4000,4002,5000,5001,6000,6003);
-- 项目开发
INSERT INTO sys_role_menu SELECT 6, id FROM sys_menu WHERE id IN
 (1000,3000,3001,7000,7001,7002,4000,4005);
```

### 2.5 演示账号与数据范围
```sql
SET @pwd = '$2a$10$REPLACE_WITH_REAL_BCRYPT_HASH_OF_Ops@2026xxxxxxxxxxxxxx';
INSERT INTO sys_user (id, username, password, real_name, dept_id) VALUES
(1001,'zhangwei', @pwd,'张伟',101),(1002,'lina',@pwd,'李娜',101),
(1003,'wanglei',  @pwd,'王磊',101),(1004,'zhaomin',@pwd,'赵敏',101),
(1005,'sunhao',   @pwd,'孙浩',102),(1006,'zhouting',@pwd,'周婷',102),
(1007,'wuhao',    @pwd,'吴昊',102),(1008,'zhengjie',@pwd,'郑洁',102),
(1009,'chenjing', @pwd,'陈静',103),(1010,'liuyang', @pwd,'刘洋',104),
(1011,'huangli',  @pwd,'黄丽',107),(1012,'xuming',  @pwd,'徐明',106),
(1000,'admin',    @pwd,'系统管理员',105);

INSERT INTO sys_user_role VALUES
(1001,1),(1002,1),(1003,1),(1004,1),
(1005,2),(1006,2),(1007,2),(1008,2),
(1009,3),(1010,4),(1011,5),(1012,6),(1000,7);

-- 数据范围：区域PM 负责华东；客户仅本单位；开发负责应用；运维默认 3 家客户
INSERT INTO sys_user_scope (id, user_id, scope_type, scope_value) VALUES
(1,1010,'REGION','华东'),
(2,1011,'CUSTOMER','20001'),
(3,1012,'APP','core-banking'),(4,1012,'APP','mobile-bank'),
(5,1012,'CUSTOMER','20001');
INSERT INTO sys_user_scope (id, user_id, scope_type, scope_value)
SELECT 100 + u.id * 10 + c.n, u.id, 'CUSTOMER', c.cid
FROM sys_user u
JOIN (SELECT 1 n,'20001' cid UNION ALL SELECT 2,'20002' UNION ALL SELECT 3,'20003') c
WHERE u.id BETWEEN 1001 AND 1009;
```
> 示例姓名与原型演示数据保持一致，实际项目请按原型 `data` 中账号清单校对。

### 2.6 字典
```sql
INSERT INTO sys_dict (id, dict_type, dict_code, dict_label, css_class, sort) VALUES
(1,'priority','P1','紧急','red',1),(2,'priority','P2','高','orange',2),
(3,'priority','P3','中','blue',3),(4,'priority','P4','低','gray',4),
(10,'ticket_status','NEW','新建','gray',1),(11,'ticket_status','ASSIGNED','已派单','blue',2),
(12,'ticket_status','PROCESSING','处理中','orange',3),(13,'ticket_status','RESOLVED','已解决','green',4),
(14,'ticket_status','CLOSED','已关闭','gray',5),
(20,'release_status','DRAFT','草稿','gray',1),(21,'release_status','APPROVING','审批中','blue',2),
(22,'release_status','APPROVED','已批准','cyan',3),(23,'release_status','RELEASING','发布中','orange',4),
(24,'release_status','DONE','已完成','green',5),(25,'release_status','ROLLBACK','已回滚','red',6),
(26,'release_status','REJECTED','已驳回','red',7),
(30,'alert_status','FIRING','告警中','red',1),(31,'alert_status','ACKED','已确认','orange',2),
(32,'alert_status','RESOLVED','已恢复','green',3),(33,'alert_status','SUPPRESSED','已抑制','gray',4),
(40,'pipeline_stage','UPLOAD','制品上传','',1),(41,'pipeline_stage','SCAN','安全扫描','',2),
(42,'pipeline_stage','DEPLOY_TEST','测试部署','',3),(43,'pipeline_stage','AUTO_TEST','自动化测试','',4),
(44,'pipeline_stage','ACCEPT','验收测试','',5),(45,'pipeline_stage','APPROVE','发布审批','',6),
(46,'pipeline_stage','RELEASE','生产发布','',7),(47,'pipeline_stage','VERIFY','发布验证','',8),
(50,'region','华东','华东','',1),(51,'region','华南','华南','',2),(52,'region','西南','西南','',3),
(53,'region','华北','华北','',4);
```

## 3. ops_customer 初始化
```sql
USE ops_customer;
INSERT INTO customer (id, code, name, region, industry, level, pm_user_id, delivery_leader_id) VALUES
(20001,'HDCB','华东城市商业银行','华东','金融','VIP',     1010,1009),
(20002,'YHWL','远航物流集团',    '华南','物流','STANDARD',NULL,1009),
(20003,'KNYL','康宁医疗健康',    '西南','医疗','STANDARD',NULL,1009);

INSERT INTO customer_sla (id, customer_id, priority, response_minutes, resolve_minutes, availability_target)
SELECT 30000 + c.id % 100 * 10 + p.n, c.id, p.pri, p.resp, p.res, IF(c.level='VIP',99.990,99.900)
FROM customer c
JOIN (SELECT 1 n,'P1' pri,5 resp,120 res UNION ALL SELECT 2,'P2',15,240
      UNION ALL SELECT 3,'P3',30,1440 UNION ALL SELECT 4,'P4',120,4320) p;
```

## 4. ops_itsm 值班规则默认值（与原型一致）
```sql
USE ops_itsm;
INSERT INTO duty_config (id, customer_id, rotation_mode, start_date, auto_assign, block_non_duty, handover_required, escalate_minutes)
VALUES (1, 0, 'BY_SHIFT', '2026-11-23', 1, 1, 1, 15);

INSERT INTO duty_slot (id, config_id, name, start_time, end_time, seq) VALUES
(1, 1, '白班', '08:00:00', '20:00:00', 1),
(2, 1, '夜班', '20:00:00', '08:00:00', 2);

INSERT INTO duty_pool (id, config_id, pool_type, user_id, seq) VALUES
(1,1,'PRIMARY',1001,1),(2,1,'PRIMARY',1002,2),(3,1,'PRIMARY',1003,3),(4,1,'PRIMARY',1004,4),
(5,1,'BACKUP', 1005,1),(6,1,'BACKUP', 1006,2),(7,1,'BACKUP', 1007,3),(8,1,'BACKUP', 1008,4);
```
规则说明：主池张伟/李娜/王磊/赵敏、备池孙浩/周婷/吴昊/郑洁，按班次轮换；告警自动派单给当班主值；非值班人员不接单；交接班必填；15 分钟未响应自动升级至备值并通知区域 PM。

## 5. ops_notify 通知模板
```sql
USE ops_notify;
INSERT INTO ntf_template (id, code, channel, title, content) VALUES
(1,'ALERT_ASSIGN','SITE','新告警派单','【${priority}】${customerName} ${title}，已派给 ${assignee}，请在 ${responseMinutes} 分钟内响应'),
(2,'ALERT_ASSIGN','SMS', NULL,       '【运维平台】${priority}告警：${title}，请及时处理'),
(3,'TICKET_ESCALATE','SITE','工单升级','工单 ${ticketNo} 超时未响应，已升级至 ${assignee}'),
(4,'RELEASE_APPROVE','SITE','发布审批','发布单 ${releaseNo}（${appCode} ${version}）待您审批'),
(5,'DUTY_REMIND','SITE','值班提醒','您将于 ${startTime} 开始 ${slotName} 值班，请准时交接'),
(6,'HANDOVER_DONE','SITE','交接完成','${fromUser} 已向 ${toUser} 完成交接，遗留工单 ${count} 个'),
(7,'PIPELINE_RESULT','SITE','流水线结果','${appCode} ${version} 阶段 ${stage} ${result}'),
(8,'MONTHLY_REPORT','EMAIL','月度运营报告','${customerName} ${month} 运营报告已生成，请查收附件');
```

## 6. XXL-JOB 任务（先执行官方 `tables_xxl_job.sql`）
```sql
USE xxl_job;
INSERT INTO xxl_job_group (id, app_name, title, address_type) VALUES
(10,'ops-maintenance','日常维护',0),(11,'ops-itsm','服务响应',0),
(12,'ops-optimize','优化提升',0),(13,'ops-system','系统管理',0),(14,'ops-incident','故障应急',0);

INSERT INTO xxl_job_info (job_group, job_desc, add_time, update_time, author, schedule_type, schedule_conf,
  misfire_strategy, executor_route_strategy, executor_handler, executor_block_strategy,
  executor_timeout, executor_fail_retry_count, glue_type, trigger_status) VALUES
(10,'按模板生成巡检任务', NOW(),NOW(),'admin','CRON','0 0 7 * * ?',   'DO_NOTHING','ROUND','inspectionPlanJob',  'SERIAL_EXECUTION',600,1,'BEAN',1),
(11,'值班换班与提醒',     NOW(),NOW(),'admin','CRON','0 50 7,19 * * ?','FIRE_ONCE_NOW','FIRST','dutyShiftJob','SERIAL_EXECUTION',60,2,'BEAN',1),
(14,'工单SLA超时升级',    NOW(),NOW(),'admin','CRON','0 * * * * ?',   'DO_NOTHING','FIRST','slaEscalateJob',     'DISCARD_LATER',  50,0,'BEAN',1),
(12,'容量日统计与预测',   NOW(),NOW(),'admin','CRON','0 30 1 * * ?',  'DO_NOTHING','ROUND','capacityDailyJob',   'SERIAL_EXECUTION',1800,1,'BEAN',1),
(12,'健康度评分',         NOW(),NOW(),'admin','CRON','0 0 2 * * ?',   'DO_NOTHING','ROUND','healthScoreJob',     'SERIAL_EXECUTION',1800,1,'BEAN',1),
(12,'月度运营报告',       NOW(),NOW(),'admin','CRON','0 0 6 1 * ?',   'DO_NOTHING','ROUND','monthlyReportJob',   'SERIAL_EXECUTION',3600,2,'BEAN',1),
(13,'审计日志归档',       NOW(),NOW(),'admin','CRON','0 0 3 * * ?',   'DO_NOTHING','FIRST','auditArchiveJob',    'SERIAL_EXECUTION',3600,1,'BEAN',1),
(13,'导出文件清理(7天)',  NOW(),NOW(),'admin','CRON','0 30 3 * * ?',  'DO_NOTHING','FIRST','exportCleanJob',     'SERIAL_EXECUTION',600,1,'BEAN',1);
```
> `xxl_job_info` 字段随版本略有差异，以所用 XXL-JOB 2.4.x 官方脚本为准调整列名。

## 7. 校验清单
- [ ] 13 个库全部创建，字符集 utf8mb4。
- [ ] 以 `admin` 登录可见全部菜单；以 `huangli`（客户）登录仅见华东城市商业银行数据。
- [ ] `GET /duty/current` 在 2026-11-23 08:00 返回张伟（主）/孙浩（备）。
- [ ] XXL-JOB 控制台可见 5 个执行器、8 个任务。
