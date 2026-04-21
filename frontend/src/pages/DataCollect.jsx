import { useState } from 'react';
import { Card, Form, Input, InputNumber, Button, DatePicker, message, Divider, Table, Tag, Space } from 'antd';
import { PlusOutlined, SendOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { collectData, collectDataBatch } from '../api';

export default function DataCollect() {
  const [form] = Form.useForm();
  const [batchData, setBatchData] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSubmitSingle = async (values) => {
    setLoading(true);
    try {
      const payload = {
        ...values,
        timestamp: values.timestamp ? values.timestamp.format('YYYY-MM-DDTHH:mm:ss') : undefined,
      };
      await collectData(payload);
      message.success('数据提交成功');
      form.resetFields();
    } catch (e) {
      message.error('提交失败: ' + (e.response?.data || e.message));
    } finally {
      setLoading(false);
    }
  };

  const handleAddToBatch = () => {
    form.validateFields().then((values) => {
      const item = {
        ...values,
        key: Date.now(),
        timestamp: values.timestamp ? values.timestamp.format('YYYY-MM-DDTHH:mm:ss') : undefined,
      };
      setBatchData((prev) => [...prev, item]);
      form.resetFields();
      message.success('已添加到批量列表');
    });
  };

  const handleSubmitBatch = async () => {
    if (batchData.length === 0) {
      message.warning('批量列表为空');
      return;
    }
    setLoading(true);
    try {
      const payload = batchData.map(({ key, ...rest }) => rest);
      await collectDataBatch(payload);
      message.success(`成功提交 ${batchData.length} 条数据`);
      setBatchData([]);
    } catch (e) {
      message.error('批量提交失败: ' + (e.response?.data || e.message));
    } finally {
      setLoading(false);
    }
  };

  const batchColumns = [
    { title: '来源', dataIndex: 'sourceId', key: 'sourceId' },
    { title: '类型', dataIndex: 'dataType', key: 'dataType', render: (t) => <Tag color="blue">{t}</Tag> },
    { title: '数值', dataIndex: 'value', key: 'value' },
    { title: '单位', dataIndex: 'unit', key: 'unit' },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button type="link" danger onClick={() => setBatchData((prev) => prev.filter((d) => d.key !== record.key))}>
          删除
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Card title="数据采集">
        <Form form={form} layout="vertical" onFinish={handleSubmitSingle} style={{ maxWidth: 600 }}>
          <Form.Item name="sourceId" label="数据来源 / 设备ID" rules={[{ required: true, message: '请输入数据来源' }]}>
            <Input placeholder="例如: sensor-001" />
          </Form.Item>
          <Form.Item name="dataType" label="数据类型" rules={[{ required: true, message: '请输入数据类型' }]}>
            <Input placeholder="例如: temperature, humidity, pressure" />
          </Form.Item>
          <Form.Item name="value" label="数据值" rules={[{ required: true, message: '请输入数据值' }]}>
            <InputNumber style={{ width: '100%' }} placeholder="例如: 25.5" step={0.1} />
          </Form.Item>
          <Form.Item name="unit" label="单位">
            <Input placeholder="例如: °C, %, hPa" />
          </Form.Item>
          <Form.Item name="tags" label="标签">
            <Input placeholder="例如: room-a, floor-2" />
          </Form.Item>
          <Form.Item name="rawData" label="原始数据 (JSON)">
            <Input.TextArea rows={3} placeholder='{"sensor":"DHT22","location":"room-a"}' />
          </Form.Item>
          <Form.Item name="timestamp" label="时间戳 (留空使用当前时间)">
            <DatePicker showTime style={{ width: '100%' }} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" loading={loading} icon={<SendOutlined />}>
              立即提交
            </Button>
            <Button onClick={handleAddToBatch} icon={<PlusOutlined />}>
              添加到批量列表
            </Button>
          </Space>
        </Form>
      </Card>

      {batchData.length > 0 && (
        <Card title={`批量数据 (${batchData.length} 条)`} style={{ marginTop: 16 }}>
          <Table columns={batchColumns} dataSource={batchData} rowKey="key" size="small" pagination={false} />
          <Button
            type="primary"
            onClick={handleSubmitBatch}
            loading={loading}
            style={{ marginTop: 16 }}
            icon={<SendOutlined />}
          >
            批量提交
          </Button>
        </Card>
      )}
    </div>
  );
}
