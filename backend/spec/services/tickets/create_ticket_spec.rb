require "rails_helper"

RSpec.describe Tickets::CreateTicket do
  it "creates the ticket and enqueues a creation notification" do
    params = { subject: "Printer broken", requester_email: "requester@example.com" }

    expect {
      described_class.new(params: params).call
    }.to change(Ticket, :count).by(1)
      .and have_enqueued_job(TicketNotificationJob).with(kind_of(Integer), "created")
  end

  it "raises and creates nothing when the ticket is invalid" do
    params = { requester_email: "requester@example.com" } # missing required subject

    expect {
      expect {
        described_class.new(params: params).call
      }.to raise_error(ActiveRecord::RecordInvalid)
    }.not_to change(Ticket, :count)
  end
end
