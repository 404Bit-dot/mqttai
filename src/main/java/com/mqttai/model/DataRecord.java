package com.mqttai.model;

import com.baomidou.mybatisplus.annotation.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 数据记录实体类
 * 用于存储收集的各种数据
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName("data_records")
public class DataRecord {

    @TableId(type = IdType.AUTO)
    private Long id;

    /**
     * 数据来源/设备ID
     */
    @TableField("source_id")
    private String sourceId;

    /**
     * 数据类型（如：temperature, humidity, pressure 等）
     */
    @TableField("data_type")
    private String dataType;

    /**
     * 数据值
     */
    @TableField("value")
    private Double value;

    /**
     * 数据单位
     */
    @TableField("unit")
    private String unit;

    /**
     * 数据标签/分类
     */
    @TableField("tags")
    private String tags;

    /**
     * 原始数据 JSON
     */
    @TableField("raw_data")
    private String rawData;

    /**
     * 数据时间戳
     */
    @TableField("`timestamp`")
    private LocalDateTime timestamp;

    /**
     * 记录创建时间
     */
    @TableField(value = "created_at", fill = FieldFill.INSERT)
    private LocalDateTime createdAt;

}
