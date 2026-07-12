require "rails_helper"

RSpec.describe "Api::V1::Users", type: :request do
  it "lists agents for assignee filters and reassignment" do
    admin = create(:user, :admin)
    create(:user, :agent, name: "Alice")

    get "/api/v1/users", headers: auth_headers(admin)

    expect(response).to have_http_status(:ok)
    body = JSON.parse(response.body)
    expect(body["users"].map { |u| u["name"] }).to include("Alice")
  end
end
