import { useRef, useState } from "react";
import { Table, Select, Input, Button, Space, Alert, Empty, Typography, Card, Row, Col, Tooltip } from "antd";
import type { TableProps } from "antd";
import { useNavigate } from "react-router-dom";
import { useTickets } from "../hooks/useTickets";
import { useAgents } from "../hooks/useAgents";
import { useTicketCounts } from "../hooks/useTicketCounts";
import { useAuth } from "../context/AuthContext";
import { StatusTag, PriorityTag } from "../components/StatusTag";
import { UserAvatar } from "../components/UserAvatar";
import { NewTicketModal } from "../components/NewTicketModal";
import { timeAgo, fullDateTime } from "../lib/time";
import type { Ticket, TicketPriority, TicketStatus } from "../types";

const STATUS_OPTIONS: { value: TicketStatus; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const PRIORITY_OPTIONS: { value: TicketPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const STAT_CARDS: { status: TicketStatus; label: string; color: string }[] = [
  { status: "open", label: "Open", color: "#2563EB" },
  { status: "in_progress", label: "In Progress", color: "#D97706" },
  { status: "resolved", label: "Resolved", color: "#059669" },
  { status: "closed", label: "Closed", color: "#6B7280" },
];

export function TicketListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: agents } = useAgents();
  const { counts } = useTicketCounts();

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [status, setStatus] = useState<TicketStatus | undefined>();
  const [priority, setPriority] = useState<TicketPriority | undefined>();
  const [assigneeId, setAssigneeId] = useState<number | undefined>();
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [sort, setSort] = useState("created_at desc");
  const [newTicketOpen, setNewTicketOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      setSearch(value);
    }, 400);
  };

  const { data, isLoading, isFetching, isError, refetch } = useTickets({
    page,
    perPage,
    status,
    priority,
    assigneeId,
    search: search || undefined,
    sort,
  });

  const toggleStatus = (value: TicketStatus) => {
    setStatus((prev) => (prev === value ? undefined : value));
    setPage(1);
  };

  const resetFilters = () => {
    setStatus(undefined);
    setPriority(undefined);
    setAssigneeId(undefined);
    setSearch("");
    setSearchInput("");
    setPage(1);
  };

  const hasFilters = Boolean(status || priority || assigneeId || search);

  const columns: TableProps<Ticket>["columns"] = [
    {
      title: "Ticket",
      dataIndex: "subject",
      render: (_, record) => (
        <div>
          <span style={{ fontWeight: 500 }}>{record.subject}</span>
          <div>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              #{record.id}
            </Typography.Text>
          </div>
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      sorter: true,
      render: (status: TicketStatus) => <StatusTag status={status} />,
    },
    {
      title: "Priority",
      dataIndex: "priority",
      sorter: true,
      render: (priority: TicketPriority) => <PriorityTag priority={priority} />,
    },
    {
      title: "Assignee",
      dataIndex: "assignee",
      render: (assignee: Ticket["assignee"]) =>
        assignee ? (
          <Space size={8}>
            <UserAvatar name={assignee.name} size={24} />
            <span>{assignee.name}</span>
          </Space>
        ) : (
          <Typography.Text type="secondary">Unassigned</Typography.Text>
        ),
    },
    {
      title: "Created",
      dataIndex: "created_at",
      sorter: true,
      render: (value: string) => (
        <Tooltip title={fullDateTime(value)}>
          <Typography.Text type="secondary">{timeAgo(value)}</Typography.Text>
        </Tooltip>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Tickets
        </Typography.Title>
        {user?.role === "admin" && (
          <Button type="primary" size="large" onClick={() => setNewTicketOpen(true)}>
            + New ticket
          </Button>
        )}
      </div>

      <Row gutter={16} style={{ marginBottom: 20 }}>
        {STAT_CARDS.map((card) => (
          <Col xs={12} sm={6} key={card.status}>
            <Card
              hoverable
              size="small"
              onClick={() => toggleStatus(card.status)}
              style={{
                borderColor: status === card.status ? card.color : undefined,
                borderWidth: status === card.status ? 2 : 1,
                cursor: "pointer",
              }}
            >
              <Space size={10}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: card.color, flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.2 }}>{counts[card.status] ?? "–"}</div>
                  <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                    {card.label}
                  </Typography.Text>
                </div>
              </Space>
            </Card>
          </Col>
        ))}
      </Row>

      <Card styles={{ body: { padding: 20 } }}>
        <Space wrap size="middle" style={{ marginBottom: 16 }}>
          <Input.Search
            placeholder="Search subject or description"
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            style={{ width: 260 }}
            allowClear
          />
          <Select
            placeholder="Status"
            allowClear
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
            options={STATUS_OPTIONS}
            style={{ width: 160 }}
          />
          <Select
            placeholder="Priority"
            allowClear
            value={priority}
            onChange={(value) => {
              setPriority(value);
              setPage(1);
            }}
            options={PRIORITY_OPTIONS}
            style={{ width: 150 }}
          />
          <Select
            placeholder="Assignee"
            allowClear
            value={assigneeId}
            onChange={(value) => {
              setAssigneeId(value);
              setPage(1);
            }}
            options={agents?.map((agent) => ({ value: agent.id, label: agent.name }))}
            style={{ width: 180 }}
          />
          {hasFilters && <Button onClick={resetFilters}>Clear filters</Button>}
        </Space>

        {isError ? (
          <Alert
            type="error"
            message="Couldn't load tickets"
            description="Something went wrong fetching the ticket list."
            action={
              <Button onClick={() => refetch()} size="small">
                Retry
              </Button>
            }
            showIcon
          />
        ) : (
          <Table<Ticket>
            rowKey="id"
            columns={columns}
            dataSource={data?.tickets ?? []}
            loading={isLoading || isFetching}
            onRow={(record) => ({
              onClick: () => navigate(`/tickets/${record.id}`),
              style: { cursor: "pointer" },
            })}
            locale={{
              emptyText: (
                <Empty description="No tickets match these filters">
                  {hasFilters && <Button onClick={resetFilters}>Clear filters</Button>}
                </Empty>
              ),
            }}
            onChange={(pagination, _filters, sorter) => {
              if (pagination.current) setPage(pagination.current);
              if (pagination.pageSize) setPerPage(pagination.pageSize);

              const activeSorter = Array.isArray(sorter) ? sorter[0] : sorter;
              if (activeSorter?.field && activeSorter.order) {
                const direction = activeSorter.order === "ascend" ? "asc" : "desc";
                setSort(`${String(activeSorter.field)} ${direction}`);
              }
            }}
            pagination={{
              current: page,
              pageSize: perPage,
              total: data?.meta.count ?? 0,
              showSizeChanger: true,
            }}
          />
        )}
      </Card>

      <NewTicketModal open={newTicketOpen} onClose={() => setNewTicketOpen(false)} />
    </div>
  );
}
