import { useState, useEffect } from 'react';
import { Card, Form, Input, Select, Button, DatePicker, message, Spin, Typography, Divider, Row, Col, Tag } from 'antd';
import { SearchOutlined, FileTextOutlined, BookOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { queryAnalysis, generateReport, getDataTypes } from '../api';

const { TextArea } = Input;
const { Paragraph, Title, Text } = Typography;
const { RangePicker } = DatePicker;

export default function Analysis() {
  const [types, setTypes] = useState([]);
  const [queryForm] = Form.useForm();
  const [reportForm] = Form.useForm();
  const [queryResult, setQueryResult] = useState(null);
  const [reportResult, setReportResult] = useState(null);
  const [queryLoading, setQueryLoading] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    getDataTypes().then((res) => setTypes(res.data)).catch(() => {});
  }, []);

  const handleQuery = async (values) => {
    setQueryLoading(true);
    setQueryResult('');
    try {
      const payload = {
        question: values.question,
        dataType: values.dataType,
        startTime: values.timeRange?.[0]?.format('YYYY-MM-DDTHH:mm:ss'),
        endTime: values.timeRange?.[1]?.format('YYYY-MM-DDTHH:mm:ss'),
      };
      const res = await queryAnalysis(payload);
      setQueryResult(res.data);
    } catch (e) {
      message.error('查询失败: ' + (e.response?.data || e.message));
    } finally {
      setQueryLoading(false);
    }
  };

  const handleReport = async (values) => {
    setReportLoading(true);
    setReportResult(null);
    try {
      const params = {
        dataType: values.dataType,
        startTime: values.timeRange?.[0]?.format('YYYY-MM-DDTHH:mm:ss'),
        endTime: values.timeRange?.[1]?.format('YYYY-MM-DDTHH:mm:ss'),
      };
      const res = await generateReport(params);
      setReportResult(res.data);
    } catch (e) {
      message.error('报告生成失败: ' + (e.response?.data || e.message));
    } finally {
      setReportLoading(false);
    }
  };

  const typeOptions = types.map((t) => ({ label: t, value: t }));

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <Card title={<><SearchOutlined /> 自然语言查询</>}>
          <Form form={queryForm} layout="vertical" onFinish={handleQuery}>
            <Form.Item name="dataType" label="数据类型" rules={[{ required: true, message: '请选择数据类型' }]}>
              <Select placeholder="选择数据类型" options={typeOptions} allowClear showSearch />
            </Form.Item>
            <Form.Item name="question" label="提问" rules={[{ required: true, message: '请输入问题' }]}>
              <TextArea rows={3} placeholder="例如: 最近一周温度变化趋势如何？有没有异常数据？" />
            </Form.Item>
            <Form.Item name="timeRange" label="时间范围 (可选)">
              <RangePicker showTime style={{ width: '100%' }} />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={queryLoading} icon={<SearchOutlined />}>
              提交查询
            </Button>
          </Form>

          {(queryLoading || queryResult) && (
            <Card style={{ marginTop: 16 }} size="small" title="分析结果">
              {queryLoading ? (
                <div style={{ textAlign: 'center', padding: 24 }}><Spin tip="AI 分析中..." /></div>
              ) : (
                <Typography>
                  <Paragraph style={{ whiteSpace: 'pre-wrap' }}>{queryResult?.answer || queryResult}</Paragraph>
                  {queryResult?.ragUsed != null && (
                    <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px dashed #d9d9d9' }}>
                      {queryResult.ragUsed ? (
                        <>
                          <Tag icon={<BookOutlined />} color="blue">
                            RAG 知识库命中 {queryResult.ragMatchCount} 条案例
                          </Tag>
                          {queryResult.ragSources?.map((s, idx) => (
                            <Tag key={idx} color="geekblue" style={{ marginTop: 4 }}>{s}</Tag>
                          ))}
                        </>
                      ) : (
                        <Tag color="default">未使用知识库</Tag>
                      )}
                    </div>
                  )}
                </Typography>
              )}
            </Card>
          )}
        </Card>
      </Col>

      <Col xs={24} lg={12}>
        <Card title={<><FileTextOutlined /> 生成分析报告</>}>
          <Form form={reportForm} layout="vertical" onFinish={handleReport}>
            <Form.Item name="dataType" label="数据类型" rules={[{ required: true, message: '请选择数据类型' }]}>
              <Select placeholder="选择数据类型" options={typeOptions} allowClear showSearch />
            </Form.Item>
            <Form.Item name="timeRange" label="时间范围 (可选)">
              <RangePicker showTime style={{ width: '100%' }} />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={reportLoading} icon={<FileTextOutlined />}>
              生成报告
            </Button>
          </Form>

          {(reportLoading || reportResult) && (
            <Card style={{ marginTop: 16 }} size="small" title="分析报告">
              {reportLoading ? (
                <div style={{ textAlign: 'center', padding: 24 }}><Spin tip="正在生成报告..." /></div>
              ) : (
                <div>
                  <Title level={5}>{reportResult?.analysisType}</Title>
                  <Text type="secondary">{reportResult?.summary}</Text>
                  <Divider />
                  <Paragraph style={{ whiteSpace: 'pre-wrap' }}>{reportResult?.details}</Paragraph>
                  {reportResult?.dataRecordCount != null && (
                    <Text type="secondary">基于 {reportResult.dataRecordCount} 条数据记录</Text>
                  )}
                  {reportResult?.ragUsed != null && (
                    <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px dashed #d9d9d9' }}>
                      {reportResult.ragUsed ? (
                        <>
                          <Tag icon={<BookOutlined />} color="blue">
                            RAG 知识库命中 {reportResult.ragMatchCount} 条案例
                          </Tag>
                          {reportResult.ragSources?.map((s, idx) => (
                            <Tag key={idx} color="geekblue" style={{ marginTop: 4 }}>{s}</Tag>
                          ))}
                        </>
                      ) : (
                        <Tag color="default">未使用知识库</Tag>
                      )}
                    </div>
                  )}
                </div>
              )}
            </Card>
          )}
        </Card>
      </Col>
    </Row>
  );
}
