package com.mqttai.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

import java.util.Map;

/**
 * AI 对话服务
 * 处理与 AI 模型的交互
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AiChatService {

    private final ChatClient chatClient;

    @Value("classpath:prompts/analysis-prompt.st")
    private Resource analysisPromptResource;

    /**
     * 通用对话
     */
    public String chat(String message) {
        log.info("发送消息到 AI: {}", message);
        try {
            return chatClient.prompt()
                    .user(message)
                    .call()
                    .content();
        } catch (Exception e) {
            log.error("AI 对话失败", e);
            return "抱歉，AI 服务暂时不可用，请稍后重试。";
        }
    }

    /**
     * 使用模板进行对话
     */
    public String chatWithTemplate(String template, Map<String, Object> variables) {
        try {
            PromptTemplate promptTemplate = new PromptTemplate(template);
            Prompt prompt = promptTemplate.create(variables);
            return chatClient.prompt(prompt).call().content();
        } catch (Exception e) {
            log.error("模板对话失败", e);
            return "分析过程中出现错误，请稍后重试。";
        }
    }

    /**
     * 数据分析对话
     */
    public String analyzeData(String dataSummary, String question) {
        try {
            PromptTemplate promptTemplate = new PromptTemplate(analysisPromptResource);
            Prompt prompt = promptTemplate.create(Map.of(
                    "dataSummary", dataSummary,
                    "question", question
            ));
            return chatClient.prompt(prompt).call().content();
        } catch (Exception e) {
            log.error("数据分析失败", e);
            return "数据分析过程中出现错误: " + e.getMessage();
        }
    }

    /**
     * 生成数据报告
     */
    public String generateReport(String dataSummary) {
        String template = """
            你是一名设备故障诊断专家。请基于以下设备数据摘要，生成一份设备运行状态与异常诊断报告：
            
            设备数据摘要：
            {dataSummary}
            
            请按以下结构生成报告：
            
            ## 1. 设备运行概况
            - 监控指标概览、数据量、时间范围
            
            ## 2. 异常检测结果
            - 列出所有发现的异常数据点
            - 标注异常值、正常范围、偏离程度
            - 异常严重程度分级（紧急/重要/一般）
            
            ## 3. 根因分析
            - 对每个异常进行根因推断
            - 分析故障模式（突发/渐发/间歇/周期性）
            - 检查不同指标间的关联异常
            
            ## 4. 趋势预警
            - 基于数据趋势预判潜在风险
            - 给出预警等级
            
            ## 5. 处置建议与维护计划
            - 紧急处置措施
            - 预防性维护建议
            - 监控策略优化建议
            
            报告要求：
            - 使用中文，结构清晰
            - 异常数据要标注具体数值和时间
            - 建议要具体可执行
            """;
        
        return chatWithTemplate(template, Map.of("dataSummary", dataSummary));
    }

}
