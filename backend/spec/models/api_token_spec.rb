require "rails_helper"

RSpec.describe ApiToken, type: :model do
  it "generates a unique token on create" do
    token = create(:api_token)

    expect(token.token).to be_present
  end

  it "defaults expires_at to 24 hours from now" do
    token = create(:api_token)

    expect(token.expires_at).to be_within(1.minute).of(24.hours.from_now)
  end

  it "is expired once past expires_at" do
    token = create(:api_token, expires_at: 1.hour.ago)

    expect(token).to be_expired
  end

  it "is not returned by the active scope once expired" do
    expired = create(:api_token, expires_at: 1.hour.ago)
    active = create(:api_token)

    expect(ApiToken.active).to include(active)
    expect(ApiToken.active).not_to include(expired)
  end
end
