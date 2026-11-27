package com.ops.common.mq;
import lombok.Data;
import java.time.LocalDateTime;
/** 领域事件信封：Topic 命名 OPS_{DOMAIN}_{EVENT}，消费按 msgKey 幂等去重。 */
@Data
public class DomainEvent<T> {
    private String msgKey;
    private String topic;
    private T payload;
    private LocalDateTime occurredAt;
}
