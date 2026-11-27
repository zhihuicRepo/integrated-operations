# 项目规则（AI 编码工具必读）
- 先阅读 docs/design/00_文档索引与总览.md，再阅读与当前服务相关的分册章节。
- 技术栈固定：JDK17、Spring Boot 3.2、Spring Cloud Alibaba 2023.0.x、MyBatis-Plus；不得引入未列出的框架。
- 统一返回 R<T>、分页 PageResult、错误码区间按 01 分册；异常走 BizException。
- 所有业务表含 customer_id 等通用字段，租户隔离由插件处理，禁止手写跨租户查询。
- 跨服务只能 Feign 查询或 MQ 事件；Topic/消费组命名见 04 分册，禁止跨库 JOIN。
- 写接口需 @AuditLog；创建类接口支持 Idempotency-Key。
- 新增表必须同步 db/migration 与 02 分册；新增接口同步 docs/openapi。
- 每个 Service 方法须附 JUnit5 单测；集成测试使用 Testcontainers。
- 业务规则以 app/frontend 原型中的类型与模拟数据为准。
