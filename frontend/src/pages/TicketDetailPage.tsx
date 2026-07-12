import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Breadcrumb,
  Card,
  Descriptions,
  Select,
  Skeleton,
  Alert,
  Button,
  Timeline,
  Empty,
  Input,
  Flex,
  Typography,
  Avatar,
} from "antd";
import { UserOutlined } from "@ant-design/icons";
import axios from "axios";
import { useTicket } from "../hooks/useTicket";
import { useChangeStatus } from "../hooks/useChangeStatus";
import { useAssignTicket } from "../hooks/useAssignTicket";
import { useAddComment } from "../hooks/useAddComment";
import { useAgents } from "../hooks/useAgents";
import { useAuth } from "../context/AuthContext";
import { StatusTag, PriorityTag } from "../components/StatusTag";
import type { TicketStatus } from "../types";

const STATUS_OPTIONS: { value: TicketStatus; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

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
        style={{ marginBottom: 16 }}
      />

      <Card title={ticket.subject} style={{ marginBottom: 16 }}>
        <Descriptions column={2} bordered size="small">
          <Descriptions.Item label="Status">
            <Select<TicketStatus>
              value={ticket.status}
              options={STATUS_OPTIONS}
              style={{ width: 160 }}
              onChange={(value) => changeStatus.mutate(value)}
              loading={changeStatus.isPending}
            />
          </Descriptions.Item>
          <Descriptions.Item label="Priority">
            <PriorityTag priority={ticket.priority} />
          </Descriptions.Item>
          <Descriptions.Item label="Requester">{ticket.requester_email}</Descriptions.Item>
          <Descriptions.Item label="Assignee">
            {user?.role === "admin" ? (
              <Select
                placeholder="Unassigned"
                allowClear={false}
                value={ticket.assignee?.id}
                options={agents?.map((agent) => ({ value: agent.id, label: agent.name }))}
                style={{ width: 180 }}
                onChange={(agentId) => {
                  const agent = agents?.find((a) => a.id === agentId);
                  if (agent) assignTicket.mutate({ agent });
                }}
                loading={assignTicket.isPending}
              />
            ) : (
              (ticket.assignee?.name ?? "Unassigned")
            )}
          </Descriptions.Item>
          <Descriptions.Item label="Created">{new Date(ticket.created_at).toLocaleString()}</Descriptions.Item>
          <Descriptions.Item label="Updated">{new Date(ticket.updated_at).toLocaleString()}</Descriptions.Item>
          <Descriptions.Item label="Description" span={2}>
            {ticket.description || <Typography.Text type="secondary">No description provided.</Typography.Text>}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="Comments" style={{ marginBottom: 16 }}>
        {ticket.comments && ticket.comments.length > 0 ? (
          <Flex vertical gap={16}>
            {ticket.comments.map((comment) => (
              <Flex key={comment.id} gap={12} style={{ borderBottom: "1px solid #f0f0f0", paddingBottom: 16 }}>
                <Avatar icon={<UserOutlined />} />
                <Flex vertical flex={1} gap={4}>
                  <Flex justify="space-between">
                    <Typography.Text strong>{comment.author.name}</Typography.Text>
                    <Typography.Text type="secondary">
                      {new Date(comment.created_at).toLocaleString()}
                    </Typography.Text>
                  </Flex>
                  <Typography.Text>{comment.body}</Typography.Text>
                </Flex>
              </Flex>
            ))}
          </Flex>
        ) : (
          <Empty description="No comments yet." image={Empty.PRESENTED_IMAGE_SIMPLE} />
        )}
        <Flex vertical gap={8} style={{ marginTop: 16 }}>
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
          >
            Add comment
          </Button>
        </Flex>
      </Card>

      <Card title="Audit log">
        {ticket.audit_log && ticket.audit_log.length > 0 ? (
          <Timeline
            items={ticket.audit_log.map((entry) => ({
              content: (
                <span>
                  <strong>{entry.user.name}</strong> changed status from <StatusTag status={entry.from_status} /> to{" "}
                  <StatusTag status={entry.to_status} /> — {new Date(entry.created_at).toLocaleString()}
                </span>
              ),
            }))}
          />
        ) : (
          <Typography.Text type="secondary">No status changes yet.</Typography.Text>
        )}
      </Card>
    </div>
  );
}
