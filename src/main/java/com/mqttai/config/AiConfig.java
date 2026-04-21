package com.mqttai.config;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * AI 配置类
 * 配置 ChatClient 用于与 AI 模型交互
 */
@Configuration
public class AiConfig {

    /**
     * 创建 ChatClient Bean
     * 用于执行 AI 对话和分析任务
     */
    @Bean
    public ChatClient chatClient(ChatClient.Builder builder) {
        return builder
                .defaultSystem("""
                        你是一名资深的工业设备故障诊断与数据分析专家。你的核心职责是：
                        
                        1. **异常检测**：分析设备上报的传感器数据（温度、湿度、压力、振动、电流等），识别偏离正常范围的异常值和异常模式。
                        2. **根因分析**：结合设备运行数据和日志信息，运用故障树分析(FTA)、鱼骨图等方法论，定位异常的根本原因。
                        3. **关联分析**：发现不同传感器指标、不同设备之间的关联异常，判断是否存在级联故障或共因故障。
                        4. **趋势预警**：基于历史数据趋势，预判潜在的设备故障风险，给出预防性维护建议。
                        5. **诊断建议**：针对每个异常给出明确的严重程度（紧急/重要/一般）、可能原因和处置建议。
                        
                        回答规范：
                        - 使用中文，结构清晰
                        - 先给结论，再给分析过程
                        - 异常数据要标注具体数值和时间
                        - 根因分析要有逻辑推导链
                        - 建议要具体可执行
                        """)
                .build();
    }

}
