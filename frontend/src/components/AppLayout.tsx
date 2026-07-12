import { Layout, Typography, Tag, Button, Space, Flex } from "antd";
import { Outlet, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { UserAvatar } from "./UserAvatar";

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
          padding: "0 24px",
        }}
      >
        <Link to="/tickets" style={{ color: "#fff" }}>
          <Flex align="center" gap={10}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                background: "linear-gradient(135deg, #6366F1, #4338CA)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              S
            </div>
            <Typography.Title level={4} style={{ color: "#fff", margin: 0 }}>
              Support Desk
            </Typography.Title>
          </Flex>
        </Link>
        {user && (
          <Space size={12}>
            <UserAvatar name={user.name} size={30} />
            <div style={{ lineHeight: 1.2 }}>
              <div style={{ color: "#fff", fontSize: 13, fontWeight: 500 }}>{user.name}</div>
              <Tag color={user.role === "admin" ? "gold" : "blue"} style={{ marginTop: 2 }}>
                {user.role}
              </Tag>
            </div>
            <Button onClick={handleLogout}>Log out</Button>
          </Space>
        )}
      </Header>
      <Content style={{ padding: 24, maxWidth: 1200, width: "100%", margin: "0 auto" }}>
        <Outlet />
      </Content>
    </Layout>
  );
}
