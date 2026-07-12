require "rails_helper"

RSpec.describe "Api::V1::Tickets", type: :request do
  let(:admin) { create(:user, :admin) }
  let(:agent) { create(:user, :agent) }
  let(:other_agent) { create(:user, :agent) }

  describe "GET /api/v1/tickets" do
    it "filters by status, sorts, and paginates with a total count" do
      create(:ticket, subject: "Old open", status: :open, created_at: 2.days.ago)
      create(:ticket, subject: "New open", status: :open, created_at: 1.day.ago)
      create(:ticket, subject: "Closed one", status: :closed)

      get "/api/v1/tickets",
          params: { q: { status_eq: "open" }, sort: "created_at desc", per_page: 1 },
          headers: auth_headers(admin)

      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body["tickets"].size).to eq(1)
      expect(body["tickets"].first["subject"]).to eq("New open")
      expect(body["meta"]["count"]).to eq(2)
    end

    it "scopes an agent's list to only their assigned tickets" do
      create(:ticket, assignee: agent)
      create(:ticket, assignee: other_agent)

      get "/api/v1/tickets", headers: auth_headers(agent)

      body = JSON.parse(response.body)
      expect(body["tickets"].size).to eq(1)
    end

    it "filters correctly by enum values that aren't the zero index" do
      # Regression test: Ransack hands enum `_eq` params straight to the DB's
      # integer-type caster, which does `"high".to_i => 0` instead of mapping
      # the enum name to its value — a filter on "open"/"low" (both index 0)
      # would pass even with that bug. Assert on non-zero-index values instead.
      create(:ticket, subject: "High priority", priority: :high)
      create(:ticket, subject: "Low priority", priority: :low)
      create(:ticket, subject: "Closed one", status: :closed)
      create(:ticket, subject: "Open one", status: :open)

      get "/api/v1/tickets", params: { q: { priority_eq: "high" } }, headers: auth_headers(admin)
      body = JSON.parse(response.body)
      expect(body["tickets"].map { |t| t["subject"] }).to eq(["High priority"])

      get "/api/v1/tickets", params: { q: { status_eq: "closed" } }, headers: auth_headers(admin)
      body = JSON.parse(response.body)
      expect(body["tickets"].map { |t| t["subject"] }).to eq(["Closed one"])
    end
  end

  describe "GET /api/v1/tickets/:id" do
    # Required: an agent must not be able to view a ticket assigned to a different agent.
    it "denies an agent from viewing another agent's ticket" do
      ticket = create(:ticket, assignee: other_agent)

      get "/api/v1/tickets/#{ticket.id}", headers: auth_headers(agent)

      expect(response).to have_http_status(:forbidden)
    end

    it "allows an agent to view their own ticket" do
      ticket = create(:ticket, assignee: agent)

      get "/api/v1/tickets/#{ticket.id}", headers: auth_headers(agent)

      expect(response).to have_http_status(:ok)
    end
  end

  describe "PATCH /api/v1/tickets/:id" do
    # Required: an agent must not be able to modify a ticket assigned to a different agent.
    it "denies an agent from updating another agent's ticket status" do
      ticket = create(:ticket, assignee: other_agent, status: :open)

      patch "/api/v1/tickets/#{ticket.id}",
            params: { ticket: { status: "resolved" } },
            headers: auth_headers(agent)

      expect(response).to have_http_status(:forbidden)
      expect(ticket.reload.status).to eq("open")
    end

    it "allows an agent to change the status of their own ticket" do
      ticket = create(:ticket, assignee: agent, status: :in_progress)

      patch "/api/v1/tickets/#{ticket.id}",
            params: { ticket: { status: "resolved" } },
            headers: auth_headers(agent)

      expect(response).to have_http_status(:ok)
      expect(ticket.reload.status).to eq("resolved")
    end
  end

  describe "POST /api/v1/tickets" do
    it "allows an admin to create a ticket" do
      post "/api/v1/tickets",
           params: { ticket: { subject: "New issue", requester_email: "a@b.com" } },
           headers: auth_headers(admin)

      expect(response).to have_http_status(:created)
    end

    it "forbids an agent from creating a ticket" do
      post "/api/v1/tickets",
           params: { ticket: { subject: "New issue", requester_email: "a@b.com" } },
           headers: auth_headers(agent)

      expect(response).to have_http_status(:forbidden)
    end
  end

  describe "PATCH /api/v1/tickets/:id/assign" do
    it "allows an admin to reassign a ticket" do
      ticket = create(:ticket)

      patch "/api/v1/tickets/#{ticket.id}/assign",
            params: { agent_id: agent.id },
            headers: auth_headers(admin)

      expect(response).to have_http_status(:ok)
      expect(ticket.reload.assignee).to eq(agent)
    end

    it "forbids an agent from reassigning a ticket" do
      ticket = create(:ticket, assignee: agent)

      patch "/api/v1/tickets/#{ticket.id}/assign",
            params: { agent_id: other_agent.id },
            headers: auth_headers(agent)

      expect(response).to have_http_status(:forbidden)
    end
  end
end
