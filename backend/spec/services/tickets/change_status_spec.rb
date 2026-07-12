require "rails_helper"

RSpec.describe Tickets::ChangeStatus do
  it "updates the status and writes an audit log entry via the decoupled event" do
    ticket = create(:ticket, status: :in_progress)
    agent = create(:user, :agent)

    described_class.new(ticket: ticket, new_status: "resolved", changed_by: agent).call

    expect(ticket.reload.status).to eq("resolved")

    log = TicketAuditLog.last
    expect(log.ticket).to eq(ticket)
    expect(log.user).to eq(agent)
    expect(log.from_status).to eq("in_progress")
    expect(log.to_status).to eq("resolved")
  end

  it "writes an audit log entry for every transition, not only resolved" do
    ticket = create(:ticket, status: :open)
    agent = create(:user, :agent)

    expect {
      described_class.new(ticket: ticket, new_status: "in_progress", changed_by: agent).call
    }.to change(TicketAuditLog, :count).by(1)
  end
end
