require "rails_helper"

RSpec.describe "Api::V1::Sessions", type: :request do
  describe "POST /api/v1/session" do
    it "logs in with valid credentials and returns a bearer token" do
      create(:user, :admin, email: "admin@example.com", password: "password123")

      post "/api/v1/session", params: { email: "admin@example.com", password: "password123" }

      expect(response).to have_http_status(:created)
      body = JSON.parse(response.body)
      expect(body["token"]).to be_present
      expect(body["user"]["role"]).to eq("admin")
    end

    it "rejects invalid credentials" do
      create(:user, email: "admin@example.com", password: "password123")

      post "/api/v1/session", params: { email: "admin@example.com", password: "wrong" }

      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe "DELETE /api/v1/session" do
    it "revokes the current token" do
      user = create(:user)

      delete "/api/v1/session", headers: auth_headers(user)

      expect(response).to have_http_status(:no_content)
      expect(ApiToken.count).to eq(0)
    end
  end
end
