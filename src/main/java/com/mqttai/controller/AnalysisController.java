package com.mqttai.controller;

import com.mqttai.model.AnalysisResult;
import com.mqttai.model.DataRecord;
import com.mqttai.service.AiChatService;
import com.mqttai.service.DataAnalysisService;
import com.mqttai.service.KnowledgeBaseService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * 数据分析控制器
 * 提供 REST API 接口
 */
@Slf4j
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AnalysisController {

    private final DataAnalysisService dataAnalysisService;
    private final AiChatService aiChatService;
    private final KnowledgeBaseService knowledgeBaseService;

    /**
     * 健康检查
     */
    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of("status", "UP", "message", "服务正常运行"));
    }

    /**
     * 收集数据
     */
    @PostMapping("/data/collect")
    public ResponseEntity<DataRecord> collectData(@Valid @RequestBody DataCollectRequest request) {
        log.info("收到数据收集请求: {}", request);

        DataRecord record = DataRecord.builder()
                .sourceId(request.sourceId())
                .dataType(request.dataType())
                .value(request.value())
                .unit(request.unit())
                .tags(request.tags())
                .rawData(request.rawData())
                .timestamp(request.timestamp() != null ? request.timestamp() : LocalDateTime.now())
                .build();

        DataRecord saved = dataAnalysisService.saveData(record);
        return ResponseEntity.ok(saved);
    }

    /**
     * 批量收集数据
     */
    @PostMapping("/data/collect/batch")
    public ResponseEntity<List<DataRecord>> collectDataBatch(@Valid @RequestBody List<DataCollectRequest> requests) {
        log.info("收到批量数据收集请求，数量: {}", requests.size());

        List<DataRecord> records = requests.stream()
                .map(req -> DataRecord.builder()
                        .sourceId(req.sourceId())
                        .dataType(req.dataType())
                        .value(req.value())
                        .unit(req.unit())
                        .tags(req.tags())
                        .rawData(req.rawData())
                        .timestamp(req.timestamp() != null ? req.timestamp() : LocalDateTime.now())
                        .build())
                .toList();

        List<DataRecord> saved = dataAnalysisService.saveDataBatch(records);
        return ResponseEntity.ok(saved);
    }

    /**
     * 自然语言查询数据
     */
    @PostMapping("/analysis/query")
    public ResponseEntity<Map<String, Object>> queryData(@Valid @RequestBody QueryRequest request) {
        log.info("收到查询请求: {}", request.question());

        LocalDateTime start = request.startTime() != null ? request.startTime() : LocalDateTime.now().minusDays(7);
        LocalDateTime end = request.endTime() != null ? request.endTime() : LocalDateTime.now();

        Map<String, Object> result = dataAnalysisService.queryData(request.question(), request.dataType(), start, end);
        return ResponseEntity.ok(result);
    }

    /**
     * 生成分析报告
     */
    @GetMapping("/analysis/report")
    public ResponseEntity<AnalysisResult> generateReport(
            @RequestParam @NotBlank String dataType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startTime,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endTime) {

        LocalDateTime start = startTime != null ? startTime : LocalDateTime.now().minusDays(7);
        LocalDateTime end = endTime != null ? endTime : LocalDateTime.now();

        log.info("生成报告: dataType={}, start={}, end={}", dataType, start, end);

        AnalysisResult result = dataAnalysisService.generateAnalysisReport(dataType, start, end);
        return ResponseEntity.ok(result);
    }

    /**
     * 获取最新数据
     */
    @GetMapping("/data/latest")
    public ResponseEntity<List<DataRecord>> getLatestData(
            @RequestParam(defaultValue = "20") int limit) {
        return ResponseEntity.ok(dataAnalysisService.getLatestData(limit));
    }

    /**
     * 获取所有数据类型
     */
    @GetMapping("/data/types")
    public ResponseEntity<List<String>> getAllDataTypes() {
        return ResponseEntity.ok(dataAnalysisService.getAllDataTypes());
    }

    /**
     * 获取所有数据来源
     */
    @GetMapping("/data/sources")
    public ResponseEntity<List<String>> getAllSourceIds() {
        return ResponseEntity.ok(dataAnalysisService.getAllSourceIds());
    }

    /**
     * 按来源获取数据
     */
    @GetMapping("/data/source/{sourceId}")
    public ResponseEntity<List<DataRecord>> getDataBySource(
            @PathVariable String sourceId,
            @RequestParam(defaultValue = "20") int limit) {
        return ResponseEntity.ok(dataAnalysisService.getLatestBySource(sourceId, limit));
    }

    /**
     * AI 通用对话（带 RAG 检索）
     */
    @PostMapping("/chat")
    public ResponseEntity<Map<String, Object>> chat(@RequestBody Map<String, String> request) {
        String message = request.get("message");
        if (message == null || message.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "消息不能为空"));
        }

        // RAG: 检索知识库中的相关故障案例
        String ragContext = knowledgeBaseService.retrieveContext(message, message);
        boolean ragUsed = !ragContext.isEmpty();
        List<String> ragSources = ragUsed ? knowledgeBaseService.getLastSearchTitles() : List.of();

        // 将 RAG 上下文注入到用户消息中
        String enrichedMessage = ragUsed ? message + "\n\n参考知识库：" + ragContext : message;
        String response = aiChatService.chat(enrichedMessage);

        Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("answer", response);
        result.put("ragUsed", ragUsed);
        result.put("ragMatchCount", ragSources.size());
        result.put("ragSources", ragSources);
        return ResponseEntity.ok(result);
    }

    // ========== 请求记录类 ==========

    public record DataCollectRequest(
            @NotBlank String sourceId,
            @NotBlank String dataType,
            @NotNull Double value,
            String unit,
            String tags,
            String rawData,
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime timestamp
    ) {}

    public record QueryRequest(
            @NotBlank String question,
            @NotBlank String dataType,
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startTime,
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endTime
    ) {}

}
