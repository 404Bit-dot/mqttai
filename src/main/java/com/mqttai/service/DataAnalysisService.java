package com.mqttai.service;

import com.mqttai.model.AnalysisResult;
import com.mqttai.model.DataRecord;
import com.mqttai.mapper.DataMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.LinkedHashMap;
import java.util.stream.Collectors;

/**
 * 数据分析服务
 * 提供数据查询、统计和 AI 分析功能
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DataAnalysisService {

    private final DataMapper dataMapper;
    private final AiChatService aiChatService;
    private final KnowledgeBaseService knowledgeBaseService;

    /**
     * 保存数据记录
     */
    public DataRecord saveData(DataRecord record) {
        if (record.getTimestamp() == null) {
            record.setTimestamp(LocalDateTime.now());
        }
        if (record.getCreatedAt() == null) {
            record.setCreatedAt(LocalDateTime.now());
        }
        dataMapper.insert(record);
        return record;
    }

    /**
     * 批量保存数据
     */
    public List<DataRecord> saveDataBatch(List<DataRecord> records) {
        for (DataRecord record : records) {
            if (record.getTimestamp() == null) {
                record.setTimestamp(LocalDateTime.now());
            }
            if (record.getCreatedAt() == null) {
                record.setCreatedAt(LocalDateTime.now());
            }
            dataMapper.insert(record);
        }
        return records;
    }

    /**
     * 获取数据摘要
     */
    public String getDataSummary(String dataType, LocalDateTime start, LocalDateTime end) {
        List<DataRecord> records = dataMapper.findByDataTypeAndTimestampBetween(dataType, start, end);

        if (records.isEmpty()) {
            return "该时间段内没有数据。";
        }

        Map<String, Object> stats = dataMapper.getStatisticsByDataTypeAndTimeRange(dataType, start, end);

        Double avg = stats.get("avgVal") != null ? ((Number) stats.get("avgVal")).doubleValue() : 0.0;
        Double max = stats.get("maxVal") != null ? ((Number) stats.get("maxVal")).doubleValue() : 0.0;
        Double min = stats.get("minVal") != null ? ((Number) stats.get("minVal")).doubleValue() : 0.0;
        Long count = stats.get("total") != null ? ((Number) stats.get("total")).longValue() : 0L;

        StringBuilder summary = new StringBuilder();
        summary.append("数据类型: ").append(dataType).append("\n");
        summary.append("时间范围: ").append(start.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME))
               .append(" 至 ")
               .append(end.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME)).append("\n");
        summary.append("记录数: ").append(count).append("\n");
        summary.append("平均值: ").append(String.format("%.2f", avg)).append("\n");
        summary.append("最大值: ").append(String.format("%.2f", max)).append("\n");
        summary.append("最小值: ").append(String.format("%.2f", min)).append("\n");

        // 添加样本数据
        summary.append("\n样本数据（最近10条）:\n");
        records.stream()
                .limit(10)
                .forEach(r -> summary.append(String.format("  - %s: %.2f %s (来源: %s)\n",
                        r.getTimestamp().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME),
                        r.getValue(),
                        r.getUnit() != null ? r.getUnit() : "",
                        r.getSourceId())));

        return summary.toString();
    }

    /**
     * 自然语言查询数据（返回带 RAG 标记的结果）
     */
    public Map<String, Object> queryData(String question, String dataType, LocalDateTime start, LocalDateTime end) {
        String dataSummary = getDataSummary(dataType, start, end);
        // RAG: 检索知识库中的相关故障案例
        String ragContext = knowledgeBaseService.retrieveContext(dataSummary, question);
        boolean ragUsed = !ragContext.isEmpty();
        List<String> ragSources = ragUsed ? knowledgeBaseService.getLastSearchTitles() : Collections.emptyList();

        String enrichedSummary = dataSummary + ragContext;
        String aiResponse = aiChatService.analyzeData(enrichedSummary, question);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("answer", aiResponse);
        result.put("ragUsed", ragUsed);
        result.put("ragMatchCount", ragSources.size());
        result.put("ragSources", ragSources);
        return result;
    }

    /**
     * 生成分析报告
     */
    public AnalysisResult generateAnalysisReport(String dataType, LocalDateTime start, LocalDateTime end) {
        String dataSummary = getDataSummary(dataType, start, end);
        // RAG: 检索知识库中的相关故障案例
        String ragContext = knowledgeBaseService.retrieveContext(dataSummary, dataType + " 异常分析");
        boolean ragUsed = !ragContext.isEmpty();
        List<String> ragSources = ragUsed ? knowledgeBaseService.getLastSearchTitles() : Collections.emptyList();

        String enrichedSummary = dataSummary + ragContext;
        String aiReport = aiChatService.generateReport(enrichedSummary);

        List<DataRecord> records = dataMapper.findByDataTypeAndTimestampBetween(dataType, start, end);

        return AnalysisResult.builder()
                .analysisType("综合数据分析")
                .summary("基于 " + records.size() + " 条数据的分析报告")
                .details(aiReport)
                .analysisTime(LocalDateTime.now())
                .dataRecordCount(records.size())
                .ragUsed(ragUsed)
                .ragMatchCount(ragSources.size())
                .ragSources(ragSources)
                .build();
    }

    /**
     * 获取最新数据
     */
    public List<DataRecord> getLatestData(int limit) {
        return dataMapper.findLatestRecords(limit);
    }

    /**
     * 获取所有数据类型
     */
    public List<String> getAllDataTypes() {
        return dataMapper.findAllDataTypes();
    }

    /**
     * 获取所有数据来源
     */
    public List<String> getAllSourceIds() {
        return dataMapper.findAllSourceIds();
    }

    /**
     * 按数据来源获取最新数据
     */
    public List<DataRecord> getLatestBySource(String sourceId, int limit) {
        return dataMapper.findLatestBySourceId(sourceId, limit);
    }

    /**
     * 检测异常值（简单统计方法）
     */
    public List<AnalysisResult.Anomaly> detectAnomalies(String dataType, LocalDateTime start, LocalDateTime end) {
        List<DataRecord> records = dataMapper.findByDataTypeAndTimestampBetween(dataType, start, end);

        if (records.size() < 10) {
            return Collections.emptyList();
        }

        // 计算均值和标准差
        double mean = records.stream().mapToDouble(DataRecord::getValue).average().orElse(0);
        double variance = records.stream()
                .mapToDouble(r -> Math.pow(r.getValue() - mean, 2))
                .average()
                .orElse(0);
        double stdDev = Math.sqrt(variance);

        // 3σ 原则检测异常
        List<AnalysisResult.Anomaly> anomalies = new ArrayList<>();
        for (DataRecord record : records) {
            double deviation = Math.abs(record.getValue() - mean);
            if (deviation > 3 * stdDev) {
                String severity = deviation > 4 * stdDev ? "HIGH" : "MEDIUM";
                anomalies.add(AnalysisResult.Anomaly.builder()
                        .description(String.format("数值 %.2f 偏离平均值 %.2f 个标准差",
                                record.getValue(), deviation / stdDev))
                        .severity(severity)
                        .detectedAt(record.getTimestamp())
                        .relatedData(Map.of(
                                "value", record.getValue(),
                                "sourceId", record.getSourceId(),
                                "mean", mean,
                                "stdDev", stdDev
                        ))
                        .build());
            }
        }

        return anomalies;
    }

}
