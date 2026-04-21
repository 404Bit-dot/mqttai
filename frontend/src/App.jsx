import { useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, theme } from 'antd';
import {
  DashboardOutlined,
  DatabaseOutlined,
  RobotOutlined,
  BookOutlined,
  FundProjectionScreenOutlined,
} from '@ant-design/icons';
import Dashboard from './pages/Dashboard';
import DataExplorer from './pages/DataExplorer';
import Chat from './pages/Chat';
import KnowledgeBase from './pages/KnowledgeBase';
import DataScreen from './pages/DataScreen';

const { Header, Content, Sider, Footer } = Layout;

const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: '仪表盘' },
  { key: '/screen', icon: <FundProjectionScreenOutlined />, label: '数据大屏' },
  { key: '/explorer', icon: <DatabaseOutlined />, label: '数据浏览' },
  { key: '/chat', icon: <RobotOutlined />, label: 'AI 对话' },
  { key: '/knowledge', icon: <BookOutlined />, label: '知识库' },
];

function App() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { token: { colorBgContainer } } = theme.useToken();

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible collapsed={collapsed} onCollapse={setCollapsed}>
        <div className="logo">
          {collapsed ? 'AI' : 'MQTT AI Analyzer'}
        </div>
        <Menu
          theme="dark"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header style={{ padding: '0 24px', background: colorBgContainer, display: 'flex', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>智能数据分析平台</h2>
        </Header>
        <Content className="site-layout-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/screen" element={<DataScreen />} />
            <Route path="/explorer" element={<DataExplorer />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/knowledge" element={<KnowledgeBase />} />
          </Routes>
        </Content>
        <Footer style={{ textAlign: 'center' }}>
          MQTT AI Analyzer &copy; 2026 - 基于 Spring AI 的智能数据分析系统
        </Footer>
      </Layout>
    </Layout>
  );
}

export default App;
