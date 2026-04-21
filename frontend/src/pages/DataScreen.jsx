import { useState, useEffect, useRef } from 'react';
import { Card, Row, Col, Tag, Statistic, Badge, Select, Spin, Typography, Progress, Tooltip as AntTooltip } from 'antd';
import {
  AlertOutlined,
  DashboardOutlined,
  ThunderboltOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  ClockCircleOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from 'recharts';
import { getLatestData, getDataTypes, getDataSources, getDataBySource } from '../api';

const { Title, Text } = Typography;

// Color palette for data types
const TYPE_COLORS = {
  temperature: '#ff4d4f',
  vibration: '#fa8c16',
  humidity: '#1890ff',
  pressure: '#52c41a',
  current: '#722ed1',
  network_latency: '#13c2c2',
};

const TYPE_LABELS = {
  temperature: { name: 'Temperature', unit: 'C', warn: 70, danger: 80 },
  vibration: { name: 'Vibration', unit: 'mm/s', warn: 5, danger: 8 },
  humidity: { name: 'Humidity', unit: '%RH', warn: 70, danger: 80 },
  pressure: { name: 'Pressure', unit: 'MPa', warn: 0.6, danger: 0.5, inverse: true },
  current: { name: 'Current', unit: 'A', warn: 26, danger: 30 },
  network_latency: { name: 'Network Latency', unit: 'ms', warn: 500, danger: 1000 },
};

export default function DataScreen() {
  const [allData, setAllData] = useState([]);
  const [dataTypes, setDataTypes] = useState([]);
  const [sources, setSources] = useState([]);
  const [sourceData, setSourceData] = useState({});
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    loadData();
    timerRef.current = setInterval(loadData, 30000); // Auto refresh every 30s
    return () => clearInterval(timerRef.current);
  }, []);

  const loadData = async () => {
    try {
      const [dataRes, typesRes, sourcesRes] = await Promise.allSettled([
        getLatestData(100),
        getDataTypes(),
        getDataSources(),
      ]);

      if (dataRes.status === 'fulfilled') setAllData(dataRes.value.data);
      if (typesRes.status === 'fulfilled') setDataTypes(typesRes.value.data);
      if (sourcesRes.status === 'fulfilled') {
        const srcList = sourcesRes.value.data;
        setSources(srcList);
        // Load data for each source
        const srcDataMap = {};
        const results = await Promise.allSettled(
          srcList.map((s) => getDataBySource(s, 100))
        );
        results.forEach((r, i) => {
          if (r.status === 'fulfilled') srcDataMap[srcList[i]] = r.value.data;
        });
        setSourceData(srcDataMap);
      }
      setLastUpdate(new Date());
    } finally {
      setLoading(false);
    }
  };

  // Compute statistics per data type
  const getTypeStats = (type) => {
    const records = allData.filter((d) => d.dataType === type);
    if (records.length === 0) return null;
    const values = records.map((r) => r.value);
    const latest = records[0]?.value;
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const max = Math.max(...values);
    const min = Math.min(...values);
    return { latest, avg, max, min, count: records.length };
  };

  // Detect anomalies
  const getAnomalies = () => {
    const anomalies = [];
    dataTypes.forEach((type) => {
      const config = TYPE_LABELS[type];
      if (!config) return;
      const records = allData.filter((d) => d.dataType === type);
      records.forEach((r) => {
        let isAnomaly = false;
        let severity = 'warning';
        if (config.inverse) {
          if (r.value <= config.danger) { isAnomaly = true; severity = 'danger'; }
          else if (r.value <= config.warn) { isAnomaly = true; severity = 'warning'; }
        } else {
          if (r.value >= config.danger) { isAnomaly = true; severity = 'danger'; }
          else if (r.value >= config.warn) { isAnomaly = true; severity = 'warning'; }
        }
        if (isAnomaly) {
          anomalies.push({ ...r, type, severity, config });
        }
      });
    });
    return anomalies.slice(0, 10);
  };

  // Prepare chart data for a source
  const getSourceChartData = (sourceId) => {
    const records = sourceData[sourceId] || [];
    return [...records].reverse().map((r) => ({
      time: r.timestamp?.substring(5, 16)?.replace('T', ' ') || '',
      value: r.value,
      type: r.dataType,
    }));
  };

  // Get health status for a type
  const getHealthStatus = (type) => {
    const config = TYPE_LABELS[type];
    if (!config) return 'normal';
    const records = allData.filter((d) => d.dataType === type);
    if (records.length === 0) return 'unknown';
    const latest = records[0]?.value;
    if (config.inverse) {
      if (latest <= config.danger) return 'danger';
      if (latest <= config.warn) return 'warning';
    } else {
      if (latest >= config.danger) return 'danger';
      if (latest >= config.warn) return 'warning';
    }
    return 'normal';
  };

  const anomalies = getAnomalies();
  const totalRecords = allData.length;
  const anomalyCount = anomalies.length;
  const healthyTypes = dataTypes.filter((t) => getHealthStatus(t) === 'normal').length;

  return (
    <div style={{ background: '#141428', minHeight: '100vh', padding: 24, margin: -24 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={3} style={{ color: '#fff', margin: 0 }}>
          <DashboardOutlined /> IoT Data Monitor
        </Title>
        <div style={{ color: '#8c8c8c' }}>
          <ClockCircleOutlined style={{ marginRight: 8 }} />
          {lastUpdate ? lastUpdate.toLocaleTimeString() : '--:--:--'}
          <ReloadOutlined
            style={{ marginLeft: 16, cursor: 'pointer', color: '#1890ff' }}
            onClick={loadData}
            spin={loading}
          />
        </div>
      </div>

      {loading && !allData.length ? (
        <div style={{ textAlign: 'center', padding: 100 }}><Spin size="large" /></div>
      ) : (
        <>
          {/* Top Stats Row */}
          <Row gutter={[16, 16]}>
            <Col xs={12} sm={6}>
              <Card style={{ background: '#1a1a3e', border: 'none' }}>
                <Statistic
                  title={<span style={{ color: '#8c8c8c' }}>Total Records</span>}
                  value={totalRecords}
                  valueStyle={{ color: '#1890ff' }}
                  prefix={<DashboardOutlined />}
                />
              </Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card style={{ background: '#1a1a3e', border: 'none' }}>
                <Statistic
                  title={<span style={{ color: '#8c8c8c' }}>Device Sources</span>}
                  value={sources.length}
                  valueStyle={{ color: '#52c41a' }}
                  prefix={<CheckCircleOutlined />}
                />
              </Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card style={{ background: '#1a1a3e', border: 'none' }}>
                <Statistic
                  title={<span style={{ color: '#8c8c8c' }}>Anomalies</span>}
                  value={anomalyCount}
                  valueStyle={{ color: anomalyCount > 0 ? '#ff4d4f' : '#52c41a' }}
                  prefix={<AlertOutlined />}
                />
              </Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card style={{ background: '#1a1a3e', border: 'none' }}>
                <Statistic
                  title={<span style={{ color: '#8c8c8c' }}>Healthy Metrics</span>}
                  value={`${healthyTypes}/${dataTypes.length}`}
                  valueStyle={{ color: healthyTypes === dataTypes.length ? '#52c41a' : '#fa8c16' }}
                  prefix={<ThunderboltOutlined />}
                />
              </Card>
            </Col>
          </Row>

          {/* Metric Cards */}
          <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
            {dataTypes.map((type) => {
              const stats = getTypeStats(type);
              const config = TYPE_LABELS[type] || { name: type, unit: '' };
              const health = getHealthStatus(type);
              const color = TYPE_COLORS[type] || '#1890ff';
              const statusColor = health === 'danger' ? '#ff4d4f' : health === 'warning' ? '#fa8c16' : '#52c41a';

              return (
                <Col xs={24} sm={12} md={8} key={type}>
                  <Card
                    style={{ background: '#1a1a3e', border: `1px solid ${statusColor}33` }}
                    title={
                      <span style={{ color: '#fff' }}>
                        <Badge color={statusColor} /> {config.name}
                      </span>
                    }
                    extra={<Tag color={statusColor}>{health.toUpperCase()}</Tag>}
                    headStyle={{ borderBottom: '1px solid #2a2a4a' }}
                  >
                    {stats ? (
                      <Row gutter={8}>
                        <Col span={12}>
                          <Statistic
                            title={<span style={{ color: '#8c8c8c', fontSize: 12 }}>Current</span>}
                            value={stats.latest?.toFixed(2)}
                            suffix={<span style={{ fontSize: 12, color: '#8c8c8c' }}>{config.unit}</span>}
                            valueStyle={{ color, fontSize: 20 }}
                          />
                        </Col>
                        <Col span={6}>
                          <Statistic
                            title={<span style={{ color: '#8c8c8c', fontSize: 12 }}>Max</span>}
                            value={stats.max?.toFixed(1)}
                            valueStyle={{ color: '#ff4d4f', fontSize: 14 }}
                          />
                        </Col>
                        <Col span={6}>
                          <Statistic
                            title={<span style={{ color: '#8c8c8c', fontSize: 12 }}>Avg</span>}
                            value={stats.avg?.toFixed(1)}
                            valueStyle={{ color: '#8c8c8c', fontSize: 14 }}
                          />
                        </Col>
                      </Row>
                    ) : (
                      <Text style={{ color: '#8c8c8c' }}>No data</Text>
                    )}
                  </Card>
                </Col>
              );
            })}
          </Row>

          {/* Charts Row */}
          <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
            {/* Multi-metric trend chart */}
            <Col xs={24} lg={16}>
              <Card
                title={<span style={{ color: '#fff' }}>Multi-Metric Trend</span>}
                style={{ background: '#1a1a3e', border: 'none' }}
                headStyle={{ borderBottom: '1px solid #2a2a4a' }}
              >
                <ResponsiveContainer width="100%" height={320}>
                  <LineChart>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
                    <XAxis dataKey="time" stroke="#8c8c8c" fontSize={11} />
                    <YAxis stroke="#8c8c8c" fontSize={11} />
                    <Tooltip
                      contentStyle={{ background: '#1a1a3e', border: '1px solid #2a2a4a' }}
                      labelStyle={{ color: '#fff' }}
                    />
                    <Legend />
                    {sources.slice(0, 3).map((src) => {
                      const chartData = getSourceChartData(src);
                      const type = chartData[0]?.type;
                      const color = TYPE_COLORS[type] || '#1890ff';
                      return (
                        <Line
                          key={src}
                          data={chartData}
                          type="monotone"
                          dataKey="value"
                          name={src}
                          stroke={color}
                          dot={false}
                          strokeWidth={2}
                        />
                      );
                    })}
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            </Col>

            {/* Anomaly List */}
            <Col xs={24} lg={8}>
              <Card
                title={
                  <span style={{ color: '#fff' }}>
                    <AlertOutlined style={{ color: '#ff4d4f', marginRight: 8 }} />
                    Recent Anomalies
                  </span>
                }
                style={{ background: '#1a1a3e', border: 'none', maxHeight: 400, overflow: 'auto' }}
                headStyle={{ borderBottom: '1px solid #2a2a4a' }}
              >
                {anomalies.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 40 }}>
                    <CheckCircleOutlined style={{ fontSize: 48, color: '#52c41a' }} />
                    <div style={{ color: '#52c41a', marginTop: 12 }}>All Normal</div>
                  </div>
                ) : (
                  anomalies.map((a, i) => (
                    <div
                      key={i}
                      style={{
                        padding: '8px 12px',
                        marginBottom: 8,
                        background: a.severity === 'danger' ? '#ff4d4f11' : '#fa8c1611',
                        borderLeft: `3px solid ${a.severity === 'danger' ? '#ff4d4f' : '#fa8c16'}`,
                        borderRadius: 4,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Text style={{ color: '#fff', fontSize: 13 }}>
                          {a.sourceId} / {a.dataType}
                        </Text>
                        <Tag color={a.severity === 'danger' ? 'red' : 'orange'} style={{ fontSize: 11 }}>
                          {a.severity === 'danger' ? 'CRITICAL' : 'WARNING'}
                        </Tag>
                      </div>
                      <div style={{ color: '#8c8c8c', fontSize: 12, marginTop: 4 }}>
                        Value: <span style={{ color: '#ff4d4f' }}>{a.value?.toFixed(2)}</span> {a.config?.unit}
                        <span style={{ marginLeft: 12 }}>
                          {a.timestamp?.replace('T', ' ')?.substring(0, 16)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </Card>
            </Col>
          </Row>

          {/* Per-source area charts */}
          <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
            {sources.map((src) => {
              const chartData = getSourceChartData(src);
              const type = chartData[0]?.type;
              const color = TYPE_COLORS[type] || '#1890ff';
              const config = TYPE_LABELS[type] || { name: type, unit: '' };

              return (
                <Col xs={24} md={12} key={src}>
                  <Card
                    title={<span style={{ color: '#fff' }}>{src} - {config.name}</span>}
                    style={{ background: '#1a1a3e', border: 'none' }}
                    headStyle={{ borderBottom: '1px solid #2a2a4a' }}
                    size="small"
                  >
                    <ResponsiveContainer width="100%" height={180}>
                      <AreaChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
                        <XAxis dataKey="time" stroke="#8c8c8c" fontSize={10} />
                        <YAxis stroke="#8c8c8c" fontSize={10} />
                        <Tooltip
                          contentStyle={{ background: '#1a1a3e', border: '1px solid #2a2a4a' }}
                          labelStyle={{ color: '#fff' }}
                        />
                        {config.warn && (
                          <ReferenceLine
                            y={config.warn}
                            stroke="#fa8c16"
                            strokeDasharray="5 5"
                            label={{ value: 'WARN', fill: '#fa8c16', fontSize: 10 }}
                          />
                        )}
                        <Area
                          type="monotone"
                          dataKey="value"
                          stroke={color}
                          fill={`${color}33`}
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </Card>
                </Col>
              );
            })}
          </Row>
        </>
      )}
    </div>
  );
}
