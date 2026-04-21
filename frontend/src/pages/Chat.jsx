import { useState, useRef, useEffect } from 'react';
import { Card, Input, Button, Spin, Tag } from 'antd';
import { SendOutlined, RobotOutlined, UserOutlined, BookOutlined } from '@ant-design/icons';
import { chatWithAI } from '../api';

export default function Chat() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: '你好！我是 AI 数据分析助手，可以帮你分析传感器数据、解答数据相关问题。请问有什么可以帮你的？' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setLoading(true);

    try {
      const res = await chatWithAI(text);
      const data = res.data;
      setMessages((prev) => [...prev, {
        role: 'assistant',
        content: data.answer || data,
        ragUsed: data.ragUsed,
        ragMatchCount: data.ragMatchCount,
        ragSources: data.ragSources,
      }]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: '抱歉，请求失败了，请稍后重试。' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Card title={<><RobotOutlined /> AI 智能对话</>} style={{ height: '100%' }}>
      <div className="chat-container">
        <div className="chat-messages">
          {messages.map((msg, i) => (
            <div key={i} className={`chat-message ${msg.role}`}>
              <div className="bubble">
                {msg.role === 'assistant' && <RobotOutlined style={{ marginRight: 8 }} />}
                {msg.role === 'user' && <UserOutlined style={{ marginRight: 8 }} />}
                {msg.content}
                {msg.ragUsed && (
                  <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px dashed #d9d9d9' }}>
                    <Tag icon={<BookOutlined />} color="blue">
                      RAG 知识库命中 {msg.ragMatchCount} 条案例
                    </Tag>
                    {msg.ragSources?.map((s, idx) => (
                      <Tag key={idx} color="geekblue" style={{ marginTop: 4 }}>{s}</Tag>
                    ))}
                  </div>
                )}
                {msg.role === 'assistant' && msg.ragUsed === false && (
                  <div style={{ marginTop: 8 }}>
                    <Tag color="default">未使用知识库</Tag>
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="chat-message assistant">
              <div className="bubble">
                <Spin size="small" /> <span style={{ marginLeft: 8 }}>正在思考...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Input.TextArea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入消息... (Enter 发送, Shift+Enter 换行)"
            autoSize={{ minRows: 1, maxRows: 4 }}
            disabled={loading}
            style={{ flex: 1 }}
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={handleSend}
            loading={loading}
            style={{ alignSelf: 'flex-end' }}
          >
            发送
          </Button>
        </div>
      </div>
    </Card>
  );
}
