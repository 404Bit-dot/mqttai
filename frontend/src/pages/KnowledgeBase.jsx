import { useState, useEffect } from 'react';
import {
  Card, Form, Input, Select, Button, Table, Tag, Space, Modal,
  message, Popconfirm, Row, Col, Divider, Empty, Typography,
} from 'antd';
import {
  PlusOutlined, SearchOutlined, DeleteOutlined, BookOutlined,
} from '@ant-design/icons';
import { addFaultCase, searchKnowledge, listKnowledge, deleteFaultCase } from '../api';

const { TextArea } = Input;
const { Text } = Typography;

const severityColors = { HIGH: 'red', MEDIUM: 'orange', LOW: 'green' };
const severityLabels = { HIGH: '紧急', MEDIUM: '重要', LOW: '一般' };

export default function KnowledgeBase() {
  const [form] = Form.useForm();
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    loadCases();
  }, []);

  const loadCases = async () => {
    setLoading(true);
    try {
      const res = await listKnowledge(50);
      setCases(res.data);
    } catch (e) {
      // 知识库可能为空，不报错
      setCases([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      loadCases();
      return;
    }
    setLoading(true);
    try {
      const res = await searchKnowledge(searchQuery, 10);
      setCases(res.data);
    } catch (e) {
      message.error('搜索失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (values) => {
    setAddLoading(true);
    try {
      const payload = {
        ...values,
        relatedMetrics: values.relatedMetrics
          ? values.relatedMetrics.split(/[,，\s]+/).filter(Boolean)
          : [],
        tags: values.tags
          ? values.tags.split(/[,，\s]+/).filter(Boolean)
          : [],
      };
      await addFaultCase(payload);
      message.success('故障案例添加成功');
      form.resetFields();
      setShowAddForm(false);
      loadCases();
    } catch (e) {
      message.error('添加失败: ' + (e.response?.data?.message || e.message));
    } finally {
      setAddLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteFaultCase(id);
      message.success('删除成功');
      loadCases();
    } catch (e) {
      message.error('删除失败');
    }
  };

  const columns = [
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      width: 180,
      render: (t) => <Text strong>{t}</Text>,
    },
    {
      title: '设备类型',
      dataIndex: 'deviceType',
      key: 'deviceType',
      width: 100,
      render: (t) => t ? <Tag>{t}</Tag> : '-',
    },
    {
      title: '故障类型',
      dataIndex: 'faultType',
      key: 'faultType',
      width: 100,
      render: (t) => t ? <Tag color="blue">{t}</Tag> : '-',
    },
    {
      title: '严重程度',
      dataIndex: 'severity',
      key: 'severity',
      width: 80,
      render: (s) => s ? <Tag color={severityColors[s]}>{severityLabels[s] || s}</Tag> : '-',
    },
    {
      title: '内容摘要',
      dataIndex: 'content',
      key: 'content',
      ellipsis: true,
      render: (c) => <Text ellipsis={{ tooltip: c }}>{c?.substring(0, 100)}</Text>,
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: (_, record) => (
        <Popconfirm title="确定删除该案例？" onConfirm={() => handleDelete(record.id)}>
          <Button type="link" danger icon={<DeleteOutlined />} size="small">删除</Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div>
      <Card title={<><BookOutlined /> 故障知识库</>}>
        <Row gutter={16} align="middle">
          <Col flex="auto">
            <Input.Search
              placeholder="搜索故障案例（如：温度异常、传感器故障）"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onSearch={handleSearch}
              enterButton={<><SearchOutlined /> 搜索</>}
              allowClear
              onClear={loadCases}
            />
          </Col>
          <Col>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setShowAddForm(true)}>
              添加案例
            </Button>
          </Col>
        </Row>

        <Table
          columns={columns}
          dataSource={cases}
          rowKey={(r) => r.id || Math.random()}
          loading={loading}
          size="small"
          style={{ marginTop: 16 }}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 800 }}
          locale={{ emptyText: <Empty description="知识库暂无数据，请添加故障案例" /> }}
        />
      </Card>

      <Modal
        title="添加故障案例"
        open={showAddForm}
        onCancel={() => setShowAddForm(false)}
        footer={null}
        width={640}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleAdd}>
          <Form.Item name="title" label="故障标题" rules={[{ required: true, message: '请输入标题' }]}>
            <Input placeholder="例如: 温度传感器持续高温告警" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="deviceType" label="设备类型">
                <Input placeholder="例如: 温湿度传感器" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="faultType" label="故障类型">
                <Select placeholder="选择类型" allowClear options={[
                  { label: '传感器异常', value: '传感器异常' },
                  { label: '通信故障', value: '通信故障' },
                  { label: '性能退化', value: '性能退化' },
                  { label: '数据异常', value: '数据异常' },
                  { label: '硬件故障', value: '硬件故障' },
                  { label: '环境异常', value: '环境异常' },
                ]} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="severity" label="严重程度">
                <Select placeholder="选择程度" allowClear options={[
                  { label: '紧急 (HIGH)', value: 'HIGH' },
                  { label: '重要 (MEDIUM)', value: 'MEDIUM' },
                  { label: '一般 (LOW)', value: 'LOW' },
                ]} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="symptom" label="故障现象" rules={[{ required: true, message: '请描述故障现象' }]}>
            <TextArea rows={3} placeholder="详细描述故障发生时的现象，如：温度持续上升超过80°C，设备报警灯闪烁..." />
          </Form.Item>
          <Form.Item name="rootCause" label="根因分析" rules={[{ required: true, message: '请填写根因分析' }]}>
            <TextArea rows={3} placeholder="分析故障的根本原因，如：冷却液循环泵故障导致散热不良..." />
          </Form.Item>
          <Form.Item name="solution" label="解决方案" rules={[{ required: true, message: '请填写解决方案' }]}>
            <TextArea rows={3} placeholder="具体的解决步骤，如：1. 检查冷却液液位 2. 更换循环泵 3. 重新校准传感器..." />
          </Form.Item>
          <Form.Item name="relatedMetrics" label="相关指标（逗号分隔）">
            <Input placeholder="例如: temperature, pressure, vibration" />
          </Form.Item>
          <Form.Item name="tags" label="标签（逗号分隔）">
            <Input placeholder="例如: 高温, 冷却系统, 循环泵" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={addLoading} block>
            提交案例
          </Button>
        </Form>
      </Modal>
    </div>
  );
}
