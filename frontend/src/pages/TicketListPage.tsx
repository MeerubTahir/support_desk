import { useRef, useState } from "react";
import { Table, Select, Input, Button, Space, Alert, Empty, Typography } from "antd";
import type { TableProps } from "antd";
import { useNavigate } from "react-router-dom";
import { useTickets } from "../hooks/useTickets";
import { useAgents } from "../hooks/useAgents";
import { useAuth } from "../context/AuthContext";
import { StatusTag, PriorityTag } from "../components/StatusTag";
import { NewTicketModal } from "../components/NewTicketModal";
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

export function TicketListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: agents } = useAgents();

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
      title: "Subject",
      dataIndex: "subject",
      render: (_, record) => <a onClick={() => navigate(`/tickets/${record.id}`)}>{record.subject}</a>,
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
        assignee?.name ?? <Typography.Text type="secondary">Unassigned</Typography.Text>,
    },
    {
      title: "Created",
      dataIndex: "created_at",
      sorter: true,
      render: (value: string) => new Date(value).toLocaleString(),
    },
  ];

  return (
    <div>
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
          style={{ width: 150 }}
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
        {user?.role === "admin" && (
          <Button type="primary" onClick={() => setNewTicketOpen(true)}>
            New ticket
          </Button>
        )}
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

      <NewTicketModal open={newTicketOpen} onClose={() => setNewTicketOpen(false)} />
    </div>
  );
}
