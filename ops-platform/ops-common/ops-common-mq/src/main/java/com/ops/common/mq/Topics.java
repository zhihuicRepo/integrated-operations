package com.ops.common.mq;
public final class Topics {
    public static final String ALERT_RAW = "OPS_ALERT_RAW";
    public static final String ALERT_EVENT = "OPS_ALERT_EVENT";
    public static final String INCIDENT_EVENT = "OPS_INCIDENT_EVENT";
    public static final String POSTMORTEM_CREATED = "OPS_POSTMORTEM_CREATED";
    public static final String CHANGE_EVENT = "OPS_CHANGE_EVENT";
    public static final String ASSET_CREATED = "OPS_ASSET_CREATED";
    public static final String PIPELINE_CALLBACK = "OPS_PIPELINE_CALLBACK";
    public static final String AUDIT_LOG = "OPS_AUDIT_LOG";
    public static final String NOTIFY = "OPS_NOTIFY";
    private Topics() {}
}
