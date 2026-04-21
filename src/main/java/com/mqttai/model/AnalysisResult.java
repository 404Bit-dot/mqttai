package com.mqttai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * 分析结果类
 * 封装 AI 分析的结果
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnalysisResult {

    /**
     * 分析类型
     */
    private String analysisType;

    /**
     * 分析摘要
     */
    private String summary;

    /**
     * 详细分析内容
     */
    private String details;

    /**
     * 关键指标
     */
    private Map<String, Object> keyMetrics;

    /**
     * 异常检测结果
     */
    private List<Anomaly> anomalies;

    /**
     * 趋势预测
     */
    private List<TrendPrediction> predictions;

    /**
     * 建议
     */
    private List<String> recommendations;

    /**
     * 分析时间
     */
    private LocalDateTime analysisTime;

    /**
     * 使用的数据记录数
     */
    private Integer dataRecordCount;

    /**
     * 是否使用了 RAG 知识库
     */
    private Boolean ragUsed;

    /**
     * RAG 检索到的相关案例数量
     */
    private Integer ragMatchCount;

    /**
     * RAG 检索到的相关案例标题
     */
    private List<String> ragSources;

    /**
     * 异常数据内部类
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Anomaly {
        private String description;
        private String severity;  // HIGH, MEDIUM, LOW
        private LocalDateTime detectedAt;
        private Map<String, Object> relatedData;
    }

    /**
     * 趋势预测内部类
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TrendPrediction {
        private String metric;
        private String trend;  // UP, DOWN, STABLE
        private Double predictedValue;
        private String confidence;
        private String timeRange;
    }

}
