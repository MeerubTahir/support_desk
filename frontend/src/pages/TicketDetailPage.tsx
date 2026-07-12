import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Breadcrumb,
  Card,
  Select,
  Skeleton,
  Alert,
  Button,
  Timeline,
  Empty,
  Input,
  Flex,
  Typography,
  Row,
  Col,
  Tooltip,
} from "antd";
import axios from "axios";
import { useTicket } from "../hooks/useTicket";
import { useChangeStatus } from "../hooks/useChangeStatus";
import { useAssignTicket } from "../hooks/useAssignTicket";
import { useAddComment } from "../hooks/useAddComment";
import { useAgents } from "../hooks/useAgents";
import { useAuth } from "../context/AuthContext";
import { StatusTag, PriorityTag } from "../components/StatusTag";
import { UserAvatar } from "../components/UserAvatar";
import { timeAgo, fullDateTime } from "../lib/time";
import type { TicketStatus } from "../types";

const STATUS_OPTIONS: { value: TicketStatus; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <Typography.Text
        type="secondary"
        style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 0.4, display: "block", marginBottom: 6 }}
      >
        {label}
      </Typography.Text>
      {children}
    </div>
  );
}

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const ticketId = Number(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: ticket, isLoading, isError, error, refetch } = useTicket(ticketId);
  const { data: agents } = useAgents();
  const changeStatus = useChangeStatus(ticketId);
  const assignTicket = useAssignTicket(ticketId);
  const addComment = useAddComment(ticketId);

  const [commentBody, setCommentBody] = useState("");

  if (isLoading) {
    return <Skeleton active />;
  }

  if (isError) {
    const httpStatus = axios.isAxiosError(error) ? error.response?.status : undefined;

    if (httpStatus === 403) {
      return (
        <Alert
          type="warning"
          showIcon
          message="Access denied"
          description="This ticket isn't assigned to you."
          action={
            <Button size="small" onClick={() => navigate("/tickets")}>
              Back to list
            </Button>
          }
        />
      );
    }

    return (
      <Alert
        type="error"
        showIcon
        message="Couldn't load this ticket"
        action={
          <Button size="small" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  if (!ticket) return null;

  const handleAddComment = async () => {
    if (!commentBody.trim()) return;
    await addComment.mutateAsync(commentBody.trim());
    setCommentBody("");
  };

  return (
    <div>
      <Breadcrumb
        items={[{ title: <a onClick={() => navigate("/tickets")}>Tickets</a> }, { title: `#${ticket.id}` }]}
        style={{ marginBottom: 12 }}
      />

      <Flex align="center" gap={12} style={{ marginBottom: 20 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          {ticket.subject}
        </Typography.Title>
        <StatusTag status={ticket.status} />
      </Flex>

      <Row gutter={24}>
        <Col xs={24} md={16}>
          <Card title="Description" style={{ marginBottom: 20 }}>
            {ticket.description || <Typography.Text type="secondary">No description provided.</Typography.Text>}
          </Card>

          <Card title={`Comments${ticket.comments?.length ? ` (${ticket.comments.length})` : ""}`}>
            {ticket.comments && ticket.comments.length > 0 ? (
              <Flex vertical gap={16} style={{ marginBottom: 20 }}>
                {ticket.comments.map((comment) => (
                  <Flex key={comment.id} gap={12} style={{ borderBottom: "1px solid #f0f0f0", paddingBottom: 16 }}>
                    <UserAvatar name={comment.author.name} />
                    <Flex vertical flex={1} gap={4}>
                      <Flex justify="space-between" align="baseline">
                        <Typography.Text strong>{comment.author.name}</Typography.Text>
                        <Tooltip title={fullDateTime(comment.created_at)}>
                          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                            {timeAgo(comment.created_at)}
                          </Typography.Text>
                        </Tooltip>
                      </Flex>
                      <Typography.Text>{comment.body}</Typography.Text>
                    </Flex>
                  </Flex>
                ))}
              </Flex>
            ) : (
              <Empty description="No comments yet." image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ marginBottom: 20 }} />
            )}
            <Flex vertical gap={8}>
              <Input.TextArea
                rows={2}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Add an internal note..."
                maxLength={2000}
              />
              <Button
                type="primary"
                onClick={handleAddComment}
                loading={addComment.isPending}
                disabled={!commentBody.trim()}
                style={{ alignSelf: "flex-end" }}
              >
                Add comment
              </Button>
            </Flex>
          </Card>
        </Col>

        <Col xs={24} md={8}>
          <Card title="Details" style={{ marginBottom: 20 }}>
            <DetailRow label="Status">
              <Select<TicketStatus>
                value={ticket.status}
                options={STATUS_OPTIONS}
                style={{ width: "100%" }}
                onChange={(value) => changeStatus.mutate(value)}
                loading={changeStatus.isPending}
              />
            </DetailRow>

            <DetailRow label="Priority">
              <PriorityTag priority={ticket.priority} />
            </DetailRow>

            <DetailRow label="Assignee">
              {user?.role === "admin" ? (
                <Select
                  placeholder="Unassigned"
                  allowClear={false}
                  value={ticket.assignee?.id}
                  options={agents?.map((agent) => ({ value: agent.id, label: agent.name }))}
                  style={{ width: "100%" }}
                  onChange={(agentId) => {
                    const agent = agents?.find((a) => a.id === agentId);
                    if (agent) assignTicket.mutate({ agent });
                  }}
                  loading={assignTicket.isPending}
                />
              ) : ticket.assignee ? (
                <Flex align="center" gap={8}>
                  <UserAvatar name={ticket.assignee.name} size={22} />
                  <span>{ticket.assignee.name}</span>
                </Flex>
              ) : (
                <Typography.Text type="secondary">Unassigned</Typography.Text>
              )}
            </DetailRow>

            <DetailRow label="Requester">{ticket.requester_email}</DetailRow>

            <DetailRow label="Created">
              <Tooltip title={fullDateTime(ticket.created_at)}>{timeAgo(ticket.created_at)}</Tooltip>
            </DetailRow>

            <div style={{ marginBottom: 0 }}>
              <Typography.Text
                type="secondary"
                style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 0.4, display: "block", marginBottom: 6 }}
              >
                Updated
              </Typography.Text>
              <Tooltip title={fullDateTime(ticket.updated_at)}>{timeAgo(ticket.updated_at)}</Tooltip>
            </div>
          </Card>

          <Card title="Audit log">
            {ticket.audit_log && ticket.audit_log.length > 0 ? (
              <Timeline
                items={ticket.audit_log.map((entry) => ({
                  content: (
                    <div>
                      <Typography.Text strong>{entry.user.name}</Typography.Text>
                      <div>
                        <StatusTag status={entry.from_status} /> <span style={{ color: "#999" }}>→</span>{" "}
                        <StatusTag status={entry.to_status} />
                      </div>
                      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                        {timeAgo(entry.created_at)}
                      </Typography.Text>
                    </div>
                  ),
                }))}
              />
            ) : (
              <Typography.Text type="secondary">No status changes yet.</Typography.Text>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
