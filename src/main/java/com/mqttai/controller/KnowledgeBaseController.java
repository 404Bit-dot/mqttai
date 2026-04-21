package com.mqttai.controller;

import com.mqttai.model.FaultCase;
import com.mqttai.service.KnowledgeBaseService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.document.Document;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 知识库管理控制器
 * 提供故障案例的增删查接口
 */
@Slf4j
@RestController
@RequestMapping("/api/knowledge")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class KnowledgeBaseController {

    private final KnowledgeBaseService knowledgeBaseService;

    /**
     * 添加故障案例
     */
    @PostMapping("/fault-case")
    public ResponseEntity<Map<String, String>> addFaultCase(@Valid @RequestBody FaultCase faultCase) {
        log.info("添加故障案例: {}", faultCase.getTitle());
        String id = knowledgeBaseService.addFaultCase(faultCase);
        return ResponseEntity.ok(Map.of("id", id, "message", "故障案例添加成功"));
    }

    /**
     * 批量添加故障案例
     */
    @PostMapping("/fault-case/batch")
    public ResponseEntity<Map<String, Object>> addFaultCases(@RequestBody List<FaultCase> faultCases) {
        log.info("批量添加故障案例，数量: {}", faultCases.size());
        List<String> ids = knowledgeBaseService.addFaultCases(faultCases);
        return ResponseEntity.ok(Map.of("ids", ids, "count", ids.size(), "message", "批量添加成功"));
    }

    /**
     * 搜索相关故障案例
     */
    @GetMapping("/search")
    public ResponseEntity<List<Map<String, Object>>> searchCases(
            @RequestParam @NotBlank String query,
            @RequestParam(defaultValue = "5") int topK) {
        log.info("搜索知识库: query={}, topK={}", query, topK);
        List<Document> results = knowledgeBaseService.searchRelevantCases(query, topK);
        List<Map<String, Object>> response = results.stream()
                .map(doc -> {
                    Map<String, Object> item = new java.util.HashMap<>(doc.getMetadata());
                    item.put("content", doc.getText());
                    return item;
                })
                .collect(Collectors.toList());
        return ResponseEntity.ok(response);
    }

    /**
     * 列出知识库中的案例
     */
    @GetMapping("/list")
    public ResponseEntity<List<Map<String, Object>>> listCases(
            @RequestParam(defaultValue = "50") int limit) {
        List<Document> results = knowledgeBaseService.listAllCases(limit);
        List<Map<String, Object>> response = results.stream()
                .map(doc -> {
                    Map<String, Object> item = new java.util.HashMap<>(doc.getMetadata());
                    item.put("content", doc.getText());
                    return item;
                })
                .collect(Collectors.toList());
        return ResponseEntity.ok(response);
    }

    /**
     * 删除故障案例
     */
    @DeleteMapping("/fault-case/{id}")
    public ResponseEntity<Map<String, String>> deleteFaultCase(@PathVariable String id) {
        log.info("删除故障案例: id={}", id);
        knowledgeBaseService.deleteFaultCase(id);
        return ResponseEntity.ok(Map.of("message", "删除成功"));
    }
}
