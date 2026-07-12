require "rails_helper"

RSpec.describe "Api::V1::Comments", type: :request do
  let(:agent) { create(:user, :agent) }
  let(:other_agent) { create(:user, :agent) }

  it "allows an agent to comment on their own ticket" do
    ticket = create(:ticket, assignee: agent)

    post "/api/v1/tickets/#{ticket.id}/comments",
         params: { comment: { body: "Working on it" } },
         headers: auth_headers(agent)

    expect(response).to have_http_status(:created)
    expect(ticket.comments.count).to eq(1)
  end

  it "forbids an agent from commenting on another agent's ticket" do
    ticket = create(:ticket, assignee: other_agent)

    post "/api/v1/tickets/#{ticket.id}/comments",
         params: { comment: { body: "Nope" } },
         headers: auth_headers(agent)

    expect(response).to have_http_status(:forbidden)
  end
end
