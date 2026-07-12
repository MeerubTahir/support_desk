import { Layout, Typography, Tag, Button, Space } from "antd";
import { Outlet, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const { Header, Content } = Layout;

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <Layout style={{ minHeight: "100svh" }}>
      <Header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <Link to="/tickets" style={{ color: "#fff" }}>
          <Typography.Title level={4} style={{ color: "#fff", margin: 0 }}>
            Support Desk
          </Typography.Title>
        </Link>
        <Space>
          <span style={{ color: "rgba(255,255,255,0.85)" }}>{user?.name}</span>
          <Tag color={user?.role === "admin" ? "gold" : "blue"}>{user?.role}</Tag>
          <Button onClick={handleLogout}>Log out</Button>
        </Space>
      </Header>
      <Content style={{ padding: 24 }}>
        <Outlet />
      </Content>
    </Layout>
  );
}
