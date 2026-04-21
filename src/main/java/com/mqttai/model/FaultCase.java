package com.mqttai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 故障案例知识库模型
 * 用于 RAG 检索的故障诊断知识
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FaultCase {

    /**
     * 案例ID
     */
    private String id;

    /**
     * 故障标题
     */
    private String title;

    /**
     * 设备类型
     */
    private String deviceType;

    /**
     * 故障类型（如：传感器异常、通信故障、性能退化等）
     */
    private String faultType;

    /**
     * 故障现象描述
     */
    private String symptom;

    /**
     * 根因分析
     */
    private String rootCause;

    /**
     * 解决方案
     */
    private String solution;

    /**
     * 严重程度 (HIGH/MEDIUM/LOW)
     */
    private String severity;

    /**
     * 相关数据指标（如：temperature, humidity, pressure）
     */
    private List<String> relatedMetrics;

    /**
     * 关键词标签
     */
    private List<String> tags;

    /**
     * 创建时间
     */
    private LocalDateTime createdAt;
}
