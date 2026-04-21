package com.mqttai.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.mqttai.model.DataRecord;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * 数据记录 Mapper 接口
 */
@Mapper
public interface DataMapper extends BaseMapper<DataRecord> {

    List<DataRecord> findByDataTypeAndTimestampBetween(@Param("dataType") String dataType,
                                                       @Param("start") LocalDateTime start,
                                                       @Param("end") LocalDateTime end);

    List<DataRecord> findLatestRecords(@Param("limit") int limit);

    List<DataRecord> findLatestBySourceId(@Param("sourceId") String sourceId, @Param("limit") int limit);

    Map<String, Object> getStatisticsByDataTypeAndTimeRange(@Param("dataType") String dataType,
                                                            @Param("start") LocalDateTime start,
                                                            @Param("end") LocalDateTime end);

    List<String> findAllDataTypes();

    List<String> findAllSourceIds();

}

