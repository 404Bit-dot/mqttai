import { useState, useEffect } from 'react';
import { Card, Table, Tag, Select, Space, Button, Empty, message } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { getLatestData, getDataTypes, getDataSources, getDataBySource } from '../api';

export default function DataExplorer() {
  const [data, setData] = useState([]);
  const [types, setTypes] = useState([]);
  const [sources, setSources] = useState([]);
  const [filterSource, setFilterSource] = useState(null);
  const [filterType, setFilterType] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadMeta();
    loadData();
  }, []);

  const loadMeta = async () => {
    try {
      const [t, s] = await Promise.all([getDataTypes(), getDataSources()]);
      setTypes(t.data);
      setSources(s.data);
    } catch (e) { /* ignore */ }
  };

  const loadData = async (sourceId = null) => {
    setLoading(true);
    try {
      let res;
      if (sourceId) {
        res = await getDataBySource(sourceId, 100);
      } else {
        res = await getLatestData(100);
      }
      setData(res.data);
    } catch (e) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSourceChange = (val) => {
    setFilterSource(val);
    loadData(val);
  };

  const filteredData = filterType ? data.filter((d) => d.dataType === filterType) : data;

  const chartData = [...filteredData]
    .reverse()
    .map((d) => ({
      time: d.timestamp?.substring(5, 19)?.replace('T', ' ') || '',
      value: d.value,
    }));

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '来源', dataIndex: 'sourceId', key: 'sourceId', render: (s) => <Tag color="green">{s}</Tag> },
    { title: '类型', dataIndex: 'dataType', key: 'dataType', render: (t) => <Tag color="blue">{t}</Tag> },
    { title: '数值', dataIndex: 'value', key: 'value', render: (v) => v?.toFixed(2) },
    { title: '单位', dataIndex: 'unit', key: 'unit' },
    { title: '标签', dataIndex: 'tags', key: 'tags' },
    { title: '时间', dataIndex: 'timestamp', key: 'timestamp', render: (t) => t?.replace('T', ' ') },
  ];

  return (
    <div>
      <Card title="数据筛选">
        <Space wrap>
          <Select
            allowClear
            placeholder="按来源筛选"
            style={{ width: 200 }}
            value={filterSource}
            onChange={handleSourceChange}
            options={sources.map((s) => ({ label: s, value: s }))}
          />
          <Select
            allowClear
            placeholder="按类型筛选"
            style={{ width: 200 }}
            value={filterType}
            onChange={setFilterType}
            options={types.map((t) => ({ label: t, value: t }))}
          />
          <Button icon={<ReloadOutlined />} onClick={() => { setFilterSource(null); setFilterType(null); loadData(); }}>
            重置
          </Button>
        </Space>
      </Card>

      <Card title="数据趋势图" style={{ marginTop: 16 }} loading={loading}>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="value" stroke="#1677ff" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <Empty description="暂无数据" />
        )}
      </Card>

      <Card title={`数据列表 (${filteredData.length} 条)`} style={{ marginTop: 16 }} loading={loading}>
        <Table
          columns={columns}
          dataSource={filteredData}
          rowKey="id"
          size="small"
          pagination={{ pageSize: 15 }}
          scroll={{ x: 800 }}
        />
      </Card>
    </div>
  );
}
