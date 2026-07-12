import { Modal, Form, Input, Select } from "antd";
import { useCreateTicket } from "../hooks/useCreateTicket";
import type { CreateTicketPayload } from "../api/tickets";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function NewTicketModal({ open, onClose }: Props) {
  const [form] = Form.useForm<CreateTicketPayload>();
  const { mutateAsync, isPending } = useCreateTicket();

  const handleOk = async () => {
    const values = await form.validateFields();
    await mutateAsync(values);
    form.resetFields();
    onClose();
  };

  const handleCancel = () => {
    form.resetFields();
    onClose();
  };

  return (
    <Modal
      title="New ticket"
      open={open}
      onOk={handleOk}
      onCancel={handleCancel}
      confirmLoading={isPending}
      okText="Create"
    >
      <Form form={form} layout="vertical" initialValues={{ priority: "medium" }}>
        <Form.Item
          label="Subject"
          name="subject"
          rules={[{ required: true, message: "Subject is required" }]}
        >
          <Input />
        </Form.Item>
        <Form.Item label="Description" name="description">
          <Input.TextArea rows={3} />
        </Form.Item>
        <Form.Item
          label="Requester email"
          name="requester_email"
          rules={[{ required: true, type: "email", message: "A valid email is required" }]}
        >
          <Input />
        </Form.Item>
        <Form.Item label="Priority" name="priority">
          <Select
            options={[
              { value: "low", label: "Low" },
              { value: "medium", label: "Medium" },
              { value: "high", label: "High" },
            ]}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
