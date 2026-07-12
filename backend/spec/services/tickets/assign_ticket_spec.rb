require "rails_helper"

RSpec.describe Tickets::AssignTicket do
  it "assigns the ticket, moves it to in_progress, and enqueues an assigned notification" do
    ticket = create(:ticket, status: :open)
    agent = create(:user, :agent)

    expect {
      described_class.new(ticket: ticket, agent: agent).call
    }.to have_enqueued_job(TicketNotificationJob).with(ticket.id, "assigned")

    ticket.reload
    expect(ticket.assignee).to eq(agent)
    expect(ticket.status).to eq("in_progress")
  end
end
