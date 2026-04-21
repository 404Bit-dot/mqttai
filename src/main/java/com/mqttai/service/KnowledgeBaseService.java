package com.mqttai.service;

import com.mqttai.model.FaultCase;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * 知识库服务
 * 管理故障案例知识库，提供 RAG 检索能力
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class KnowledgeBaseService {

    private final VectorStore vectorStore;

    /**
     * 最近一次搜索命中的案例标题（用于 RAG 标记）
     */
    private List<String> lastSearchTitles = Collections.emptyList();

    /**
     * 添加故障案例到知识库
     */
    public String addFaultCase(FaultCase faultCase) {
        String id = faultCase.getId() != null ? faultCase.getId() : UUID.randomUUID().toString();
        faultCase.setId(id);
        if (faultCase.getCreatedAt() == null) {
            faultCase.setCreatedAt(LocalDateTime.now());
        }

        // 构建向量化文本内容
        String content = buildDocumentContent(faultCase);

        // 构建元数据
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("id", id);
        metadata.put("title", faultCase.getTitle());
        metadata.put("deviceType", faultCase.getDeviceType() != null ? faultCase.getDeviceType() : "");
        metadata.put("faultType", faultCase.getFaultType() != null ? faultCase.getFaultType() : "");
        metadata.put("severity", faultCase.getSeverity() != null ? faultCase.getSeverity() : "");
        metadata.put("type", "fault_case");

        if (faultCase.getRelatedMetrics() != null) {
            metadata.put("relatedMetrics", String.join(",", faultCase.getRelatedMetrics()));
        }
        if (faultCase.getTags() != null) {
            metadata.put("tags", String.join(",", faultCase.getTags()));
        }

        Document document = new Document(id, content, metadata);
        vectorStore.add(List.of(document));

        log.info("故障案例已添加到知识库: id={}, title={}", id, faultCase.getTitle());
        return id;
    }

    /**
     * 批量添加故障案例
     */
    public List<String> addFaultCases(List<FaultCase> faultCases) {
        return faultCases.stream()
                .map(this::addFaultCase)
                .collect(Collectors.toList());
    }

    /**
     * 根据查询文本检索相关故障案例
     */
    public List<Document> searchRelevantCases(String query, int topK) {
        try {
            return vectorStore.similaritySearch(
                    SearchRequest.builder()
                            .query(query)
                            .topK(topK)
                            .similarityThreshold(0.5)
                            .build()
            );
        } catch (Exception e) {
            log.error("知识库检索失败", e);
            return Collections.emptyList();
        }
    }

    /**
     * 获取最近一次检索命中的案例标题
     */
    public List<String> getLastSearchTitles() {
        return lastSearchTitles;
    }

    /**
     * 根据数据摘要和问题检索相关故障案例，并格式化为上下文
     */
    public String retrieveContext(String dataSummary, String question) {
        String searchQuery = question + " " + dataSummary;
        List<Document> results = searchRelevantCases(searchQuery, 5);

        if (results.isEmpty()) {
            lastSearchTitles = Collections.emptyList();
            return "";
        }

        // 记录命中的案例标题
        lastSearchTitles = results.stream()
                .map(doc -> (String) doc.getMetadata().getOrDefault("title", "未知案例"))
                .collect(Collectors.toList());

        StringBuilder context = new StringBuilder();
        context.append("\n## 相关历史故障案例（来自知识库）\n\n");

        for (int i = 0; i < results.size(); i++) {
            Document doc = results.get(i);
            context.append("### 案例 ").append(i + 1).append(": ")
                    .append(doc.getMetadata().getOrDefault("title", "未知"))
                    .append("\n");
            context.append(doc.getText()).append("\n\n");
        }

        return context.toString();
    }

    /**
     * 删除故障案例
     */
    public void deleteFaultCase(String id) {
        vectorStore.delete(List.of(id));
        log.info("故障案例已从知识库删除: id={}", id);
    }

    /**
     * 获取所有故障案例（通过广泛搜索）
     */
    public List<Document> listAllCases(int limit) {
        try {
            return vectorStore.similaritySearch(
                    SearchRequest.builder()
                            .query("故障 异常 设备 传感器 告警")
                            .topK(limit)
                            .similarityThreshold(0.0)
                            .build()
            );
        } catch (Exception e) {
            log.error("列出知识库案例失败", e);
            return Collections.emptyList();
        }
    }

    /**
     * 构建文档内容文本
     */
    private String buildDocumentContent(FaultCase fc) {
        StringBuilder sb = new StringBuilder();
        sb.append("故障标题: ").append(fc.getTitle()).append("\n");

        if (fc.getDeviceType() != null) {
            sb.append("设备类型: ").append(fc.getDeviceType()).append("\n");
        }
        if (fc.getFaultType() != null) {
            sb.append("故障类型: ").append(fc.getFaultType()).append("\n");
        }
        if (fc.getSeverity() != null) {
            sb.append("严重程度: ").append(fc.getSeverity()).append("\n");
        }

        sb.append("故障现象: ").append(fc.getSymptom()).append("\n");
        sb.append("根因分析: ").append(fc.getRootCause()).append("\n");
        sb.append("解决方案: ").append(fc.getSolution()).append("\n");

        if (fc.getRelatedMetrics() != null && !fc.getRelatedMetrics().isEmpty()) {
            sb.append("相关指标: ").append(String.join(", ", fc.getRelatedMetrics())).append("\n");
        }
        if (fc.getTags() != null && !fc.getTags().isEmpty()) {
            sb.append("标签: ").append(String.join(", ", fc.getTags())).append("\n");
        }

        return sb.toString();
    }
}

