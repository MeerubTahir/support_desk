require "rails_helper"

RSpec.describe Ticket, type: :model do
  it { is_expected.to validate_presence_of(:subject) }
  it { is_expected.to validate_presence_of(:requester_email) }
  it { is_expected.to define_enum_for(:status).with_values(open: 0, in_progress: 1, resolved: 2, closed: 3) }
  it { is_expected.to define_enum_for(:priority).with_values(low: 0, medium: 1, high: 2) }
  it { is_expected.to belong_to(:assignee).class_name("User").optional }
  it { is_expected.to have_many(:comments) }
  it { is_expected.to have_many(:ticket_audit_logs) }

  it "defaults to open status and medium priority" do
    ticket = create(:ticket)

    expect(ticket.status).to eq("open")
    expect(ticket.priority).to eq("medium")
  end
end
