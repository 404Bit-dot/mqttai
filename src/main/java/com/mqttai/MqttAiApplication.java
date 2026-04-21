package com.mqttai;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * MQTT AI 分析系统主应用
 * 基于 Spring AI 的智能数据分析平台
 */
@SpringBootApplication
@MapperScan("com.mqttai.mapper")
public class MqttAiApplication {

    public static void main(String[] args) {
        SpringApplication.run(MqttAiApplication.class, args);
    }

}
