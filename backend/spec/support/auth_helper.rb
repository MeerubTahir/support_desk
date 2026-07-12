module AuthHelper
  def auth_headers(user)
    token = user.api_tokens.create!
    { "Authorization" => "Bearer #{token.token}" }
  end
end

RSpec.configure do |config|
  config.include AuthHelper, type: :request
end
