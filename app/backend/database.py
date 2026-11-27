import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime

from .config import BOOTSTRAP_ADMIN, DB_PATH

SCHEMA = """
CREATE TABLE IF NOT EXISTS sys_user (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  real_name TEXT NOT NULL,
  dept TEXT,
  phone TEXT,
  email TEXT,
  role_code TEXT NOT NULL DEFAULT 'L1_ENGINEER',
  data_scope TEXT NOT NULL DEFAULT 'CUSTOMER',
  customer_ids TEXT NOT NULL DEFAULT 'c1,c2,c3',
  status TEXT NOT NULL DEFAULT 'ENABLED',
  last_login_at TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sys_role (
  code TEXT PRIMARY KEY, name TEXT NOT NULL, data_scope TEXT NOT NULL, remark TEXT
);
CREATE TABLE IF NOT EXISTS sys_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT, module TEXT NOT NULL, action TEXT NOT NULL, target TEXT,
  customer_id TEXT, result TEXT NOT NULL DEFAULT 'SUCCESS', ip TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS customer (
  id TEXT PRIMARY KEY, code TEXT NOT NULL, name TEXT NOT NULL, short TEXT NOT NULL,
  region TEXT NOT NULL, industry TEXT, tier TEXT, contact TEXT, phone TEXT,
  sla_target REAL, contract_end TEXT
);
CREATE TABLE IF NOT EXISTS alm_event (
  id TEXT PRIMARY KEY, customer_id TEXT NOT NULL, title TEXT NOT NULL, level TEXT NOT NULL,
  source TEXT NOT NULL, asset TEXT NOT NULL, status TEXT NOT NULL, owner TEXT NOT NULL DEFAULT '',
  first_at TEXT NOT NULL, last_at TEXT NOT NULL, occur_count INTEGER NOT NULL DEFAULT 1,
  fingerprint TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS obs_target (
  id TEXT PRIMARY KEY, customer_id TEXT NOT NULL, app_code TEXT NOT NULL, name TEXT NOT NULL,
  signal_type TEXT NOT NULL, datasource TEXT NOT NULL, endpoint TEXT, status TEXT NOT NULL DEFAULT 'UP'
);
CREATE TABLE IF NOT EXISTS obs_metric (
  id INTEGER PRIMARY KEY AUTOINCREMENT, target_id TEXT NOT NULL, ts TEXT NOT NULL,
  cpu REAL NOT NULL, mem REAL NOT NULL, disk REAL NOT NULL, latency REAL NOT NULL, error_rate REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS obs_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT, target_id TEXT NOT NULL, ts TEXT NOT NULL,
  level TEXT NOT NULL, trace_id TEXT, content TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS obs_event (
  id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id TEXT NOT NULL, app_code TEXT NOT NULL,
  event_type TEXT NOT NULL, content TEXT NOT NULL, event_time TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS agent_conversation (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS agent_message (
  id INTEGER PRIMARY KEY AUTOINCREMENT, conversation_id TEXT NOT NULL, role TEXT NOT NULL,
  content TEXT NOT NULL, payload TEXT, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_alm_customer ON alm_event(customer_id, status);
CREATE INDEX IF NOT EXISTS idx_metric_target ON obs_metric(target_id, ts);
CREATE INDEX IF NOT EXISTS idx_agent_msg_conv ON agent_message(conversation_id, id);
"""


@contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    # 沙箱环境禁止删除临时文件：使用内存日志，避免生成 *.db-journal / *.db-wal
    conn.execute("PRAGMA journal_mode = MEMORY")
    conn.execute("PRAGMA temp_store = MEMORY")
    conn.execute("PRAGMA synchronous = OFF")
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def _now() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def _seed(conn: sqlite3.Connection) -> None:
    # 延迟导入，避免 security <-> database 循环依赖
    from .security import hash_password

    if conn.execute("SELECT COUNT(*) FROM sys_user").fetchone()[0] == 0:
        username, password, real_name, role, scope = BOOTSTRAP_ADMIN
        conn.execute(
            """INSERT INTO sys_user (id, username, password, real_name, dept, role_code, data_scope, customer_ids, status, created_at)
               VALUES (?,?,?,?,?,?,?,?,?,?)""",
            ("U-ADMIN", username, hash_password(password), real_name, "平台管理组", role, scope, "c1,c2,c3", "ENABLED", _now()),
        )
        # 与前端原型一致的演示账号（密码同为 admin）
        people = [
            ("U01", "zhangwei", "张伟", "L1_ENGINEER", "一线运维组"),
            ("U02", "lina", "李娜", "L1_ENGINEER", "一线运维组"),
            ("U03", "wanglei", "王磊", "L2_ENGINEER", "二线运维组"),
            ("U04", "zhaomin", "赵敏", "L2_ENGINEER", "二线运维组"),
            ("U05", "sunhao", "孙浩", "L2_ENGINEER", "二线运维组"),
            ("U06", "liuyang", "刘洋", "REGION_PM", "区域服务部"),
            ("U07", "huangli", "黄丽", "CUSTOMER", "客户单位"),
            ("U08", "xuming", "徐明", "DEVELOPER", "产研中心"),
        ]
        for uid, uname, name, role_code, dept in people:
            conn.execute(
                """INSERT INTO sys_user (id, username, password, real_name, dept, role_code, data_scope, customer_ids, status, created_at)
                   VALUES (?,?,?,?,?,?,?,?,?,?)""",
                (uid, uname, hash_password("admin"), name, dept, role_code,
                 "ALL" if role_code == "ADMIN" else ("REGION" if role_code == "REGION_PM" else "CUSTOMER"),
                 "c1" if role_code == "CUSTOMER" else "c1,c2,c3", "ENABLED", _now()),
            )

    if conn.execute("SELECT COUNT(*) FROM sys_role").fetchone()[0] == 0:
        for code, name, scope in [
            ("ADMIN", "管理员", "ALL"), ("L1_ENGINEER", "L1运维工程师", "CUSTOMER"),
            ("L2_ENGINEER", "L2运维工程师", "CUSTOMER"), ("REGION_PM", "区域PM", "REGION"),
            ("CUSTOMER", "客户", "CUSTOMER"), ("DEVELOPER", "项目开发", "CUSTOMER"),
            ("DELIVERY_LEADER", "交付Leader", "CUSTOMER"),
        ]:
            conn.execute("INSERT INTO sys_role (code, name, data_scope) VALUES (?,?,?)", (code, name, scope))

    if conn.execute("SELECT COUNT(*) FROM customer").fetchone()[0] == 0:
        for row in [
            ("c1", "HDCB", "华东城市商业银行", "华东城商行", "华东", "金融", "白金", "王立新", "138-0011-2233", 99.99, "2027-12-31"),
            ("c2", "YHWL", "远航物流集团", "远航物流", "华南", "物流", "金牌", "陈思远", "139-2233-4455", 99.95, "2027-06-30"),
            ("c3", "KNYL", "康宁医疗健康", "康宁医疗", "西南", "医疗", "标准", "刘佳", "137-6677-8899", 99.9, "2027-03-31"),
        ]:
            conn.execute("INSERT INTO customer VALUES (?,?,?,?,?,?,?,?,?,?,?)", row)

    if conn.execute("SELECT COUNT(*) FROM alm_event").fetchone()[0] == 0:
        profiles = {
            "c1": ("核心账务", "Oracle-核心库", "Kafka-交易总线", "bank"),
            "c2": ("运单中心", "PostgreSQL-运单库", "RocketMQ-调度总线", "logi"),
            "c3": ("HIS 门诊", "SQLServer-HIS库", "RabbitMQ-消息", "med"),
        }
        levels = ["P1", "P2", "P3", "P2", "P3", "P4", "P2"]
        sources = ["APM", "数据库监控", "Prometheus", "中间件监控", "SNMP Trap", "拨测", "Kubernetes"]
        statuses = ["处理中", "未处理", "已认领", "未处理", "已恢复", "未处理", "已恢复"]
        owners = ["张伟", "", "李娜", "", "王磊", "", "赵敏"]
        counts = [23, 8, 3, 15, 1, 6, 11]
        people = ["张伟", "李娜", "王磊", "赵敏", "孙浩", "周婷", "吴昊", "郑洁"]
        for ci, (cid, (app, db, mw, prefix)) in enumerate(profiles.items()):
            titles = [
                f"{app} 接口错误率 > 5%", f"{db} 慢 SQL 数量激增",
                f"{prefix}-app-03 磁盘使用率 87%", f"{mw} 消费堆积 12万条",
                f"{prefix}-core-sw01 端口 Gi0/12 down", f"{app} 拨测响应 1.8s",
                f"{prefix}-k8s-prod Pod 重启频繁",
            ]
            assets = [app, db, f"{prefix}-app-03", mw, f"{prefix}-core-sw01", app, f"{prefix}-k8s-prod"]
            for i, title in enumerate(titles):
                at = f"2026-11-26 {10 - i:02d}:{10 + i * 7:02d}:00"
                conn.execute(
                    """INSERT INTO alm_event (id, customer_id, title, level, source, asset, status, owner,
                                              first_at, last_at, occur_count, fingerprint)
                       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
                    (f"ALM-{cid}-{i+1}", cid, title, levels[i], sources[i], assets[i], statuses[i],
                     owners[i] if i % 2 == 0 else (people[i % len(people)] if statuses[i] != "未处理" else ""),
                     at, at, counts[i], f"{cid}-{assets[i]}-{title}"),
                )

    if conn.execute("SELECT COUNT(*) FROM obs_target").fetchone()[0] == 0:
        targets = [
            ("T-c1-01", "c1", "core-banking", "核心账务系统", "METRIC", "PROMETHEUS"),
            ("T-c1-02", "c1", "core-banking", "核心账务-链路", "TRACE", "SKYWALKING"),
            ("T-c1-03", "c1", "payment-gateway", "支付网关", "LOG", "ELK"),
            ("T-c2-01", "c2", "waybill-center", "运单中心", "METRIC", "PROMETHEUS"),
            ("T-c3-01", "c3", "his-outpatient", "HIS 门诊", "METRIC", "PROMETHEUS"),
        ]
        for tid, cid, app, name, signal, ds in targets:
            conn.execute("INSERT INTO obs_target VALUES (?,?,?,?,?,?,?,?)",
                         (tid, cid, app, name, signal, ds, f"http://{ds.lower()}:9090", "UP"))
        # 可复现的指标序列（24 点）
        import math
        for tid in [t[0] for t in targets]:
            for i in range(24):
                wave = math.sin(i / 3.2) * 8
                conn.execute(
                    "INSERT INTO obs_metric (target_id, ts, cpu, mem, disk, latency, error_rate) VALUES (?,?,?,?,?,?,?)",
                    (tid, f"2026-11-26 {i:02d}:00:00", round(42 + wave, 1), round(61 + wave / 2, 1),
                     round(70 + i * 0.4, 1), round(180 + wave * 6, 1), round(max(0.1, 1.8 + wave / 9), 2)),
                )
        logs = [
            ("ERROR", "TraceNotFound", "core-banking 交易链路超时，tradeId=88213"),
            ("WARN", "trace-9f2c1", "慢 SQL 检测：SELECT * FROM acct_order WHERE status=?"),
            ("INFO", "trace-31ab7", "支付网关健康检查通过"),
            ("ERROR", "trace-77bd2", "Kafka 消费组 waybill-consumer rebalance"),
        ]
        for tid in ["T-c1-03", "T-c1-01", "T-c2-01"]:
            for i, (level, trace, content) in enumerate(logs):
                conn.execute("INSERT INTO obs_log (target_id, ts, level, trace_id, content) VALUES (?,?,?,?,?)",
                             (tid, f"2026-11-26 {9+i:02d}:12:00", level, trace, content))
        for cid, app, etype, content in [
            ("c1", "core-banking", "DEPLOY", "v3.8.2 生产发布完成"),
            ("c1", "core-banking", "CONFIG", "连接池最大连接数 200 → 300"),
            ("c2", "waybill-center", "SCALE", "副本数 4 → 6"),
        ]:
            conn.execute("INSERT INTO obs_event (customer_id, app_code, event_type, content, event_time) VALUES (?,?,?,?,?)",
                         (cid, app, etype, content, "2026-11-26 10:30:00"))


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(SCHEMA)
        _seed(conn)


def audit(username: str, module: str, action: str, target: str = "", customer_id: str = "", result: str = "SUCCESS") -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO sys_audit_log (username, module, action, target, customer_id, result, ip, created_at) VALUES (?,?,?,?,?,?,?,?)",
            (username, module, action, target, customer_id, result, "127.0.0.1", _now()),
        )


def dumps(value) -> str:
    return json.dumps(value, ensure_ascii=False)
