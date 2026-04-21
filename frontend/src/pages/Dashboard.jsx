import { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, Badge, message } from 'antd';
import {
  CheckCircleOutlined,
  DatabaseOutlined,
  NodeIndexOutlined,
  ClusterOutlined,
} from '@ant-design/icons';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { checkHealth, getLatestData, getDataTypes, getDataSources } from '../api';

export default function Dashboard() {
  const [health, setHealth] = useState(null);
  const [latestData, setLatestData] = useState([]);
  const [dataTypes, setDataTypes] = useState([]);
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [healthRes, dataRes, typesRes, sourcesRes] = await Promise.allSettled([
        checkHealth(),
        getLatestData(50),
        getDataTypes(),
        getDataSources(),
      ]);
      if (healthRes.status === 'fulfilled') setHealth(healthRes.value.data);
      if (dataRes.status === 'fulfilled') setLatestData(dataRes.value.data);
      if (typesRes.status === 'fulfilled') setDataTypes(typesRes.value.data);
      if (sourcesRes.status === 'fulfilled') setSources(sourcesRes.value.data);
    } catch (e) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const chartData = [...latestData]
    .reverse()
    .map((d) => ({
      time: d.timestamp?.substring(11, 19) || '',
      value: d.value,
      type: d.dataType,
    }));

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '来源', dataIndex: 'sourceId', key: 'sourceId' },
    {
      title: '类型',
      dataIndex: 'dataType',
      key: 'dataType',
      render: (t) => <Tag color="blue">{t}</Tag>,
    },
    {
      title: '数值',
      dataIndex: 'value',
      key: 'value',
      render: (v) => v?.toFixed(2),
    },
    { title: '单位', dataIndex: 'unit', key: 'unit' },
    { title: '时间', dataIndex: 'timestamp', key: 'timestamp', render: (t) => t?.replace('T', ' ') },
  ];

  return (
    <div>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="服务状态"
              value={health ? '运行中' : '检测中...'}
              prefix={<Badge status={health ? 'success' : 'processing'} />}
              valueStyle={{ color: health ? '#3f8600' : '#999' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="最新记录数" value={latestData.length} prefix={<DatabaseOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="数据类型" value={dataTypes.length} prefix={<NodeIndexOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="数据来源" value={sources.length} prefix={<ClusterOutlined />} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={14}>
          <Card title="数据趋势" loading={loading}>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#1677ff" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="数据来源 & 类型" loading={loading}>
            <div style={{ marginBottom: 16 }}>
              <strong>数据类型：</strong>
              {dataTypes.map((t) => (
                <Tag color="blue" key={t} style={{ margin: 4 }}>{t}</Tag>
              ))}
              {dataTypes.length === 0 && <span style={{ color: '#999' }}>暂无数据</span>}
            </div>
            <div>
              <strong>数据来源：</strong>
              {sources.map((s) => (
                <Tag color="green" key={s} style={{ margin: 4 }}>{s}</Tag>
              ))}
              {sources.length === 0 && <span style={{ color: '#999' }}>暂无数据</span>}
            </div>
          </Card>
        </Col>
      </Row>

      <Card title="最新数据记录" style={{ marginTop: 16 }} loading={loading}>
        <Table
          columns={columns}
          dataSource={latestData}
          rowKey="id"
          size="small"
          pagination={{ pageSize: 10 }}
          scroll={{ x: 600 }}
        />
      </Card>
    </div>
  );
}
