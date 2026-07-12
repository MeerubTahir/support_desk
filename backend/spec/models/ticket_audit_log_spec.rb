require "rails_helper"

RSpec.describe TicketAuditLog, type: :model do
  it { is_expected.to validate_presence_of(:from_status) }
  it { is_expected.to validate_presence_of(:to_status) }
  it { is_expected.to belong_to(:ticket) }
  it { is_expected.to belong_to(:user) }

  it "orders newest first" do
    ticket = create(:ticket)
    older = create(:ticket_audit_log, ticket: ticket, created_at: 2.days.ago)
    newer = create(:ticket_audit_log, ticket: ticket, created_at: 1.day.ago)

    expect(TicketAuditLog.all).to eq([ newer, older ])
  end
end
