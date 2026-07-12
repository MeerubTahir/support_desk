require "rails_helper"

RSpec.describe User, type: :model do
  it { is_expected.to validate_presence_of(:email) }
  it { is_expected.to validate_presence_of(:name) }
  it { is_expected.to have_secure_password }
  it { is_expected.to define_enum_for(:role).with_values(admin: 0, agent: 1) }

  it "is invalid with a duplicate email" do
    create(:user, email: "dup@example.com")
    duplicate = build(:user, email: "dup@example.com")

    expect(duplicate).not_to be_valid
  end

  it "normalizes email to lowercase" do
    user = create(:user, email: "MiXed@Example.com")

    expect(user.email).to eq("mixed@example.com")
  end
end
