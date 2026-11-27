import tempfile
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent.parent
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

# 临时文件统一落在项目 tmp/ 下，避免沙箱回退到项目根目录产生散落文件
TMP_DIR = PROJECT_ROOT / "tmp" / "sandbox"
TMP_DIR.mkdir(parents=True, exist_ok=True)
tempfile.tempdir = str(TMP_DIR)

DB_PATH = DATA_DIR / "ops_platform_local.db"
JWT_SECRET = "ops-platform-local-dev-secret-change-me-in-production"
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_TTL = 8 * 3600
REFRESH_TOKEN_TTL = 7 * 24 * 3600

# 演示账号：admin / admin（与需求一致）
BOOTSTRAP_ADMIN = ("admin", "admin", "系统管理员", "ADMIN", "ALL")
