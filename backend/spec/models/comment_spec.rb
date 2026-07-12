require "rails_helper"

RSpec.describe Comment, type: :model do
  it { is_expected.to validate_presence_of(:body) }
  it { is_expected.to belong_to(:ticket) }
  it { is_expected.to belong_to(:author).class_name("User") }
end
