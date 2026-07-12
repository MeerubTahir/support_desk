class ApiToken < ApplicationRecord
  belongs_to :user

  before_validation :generate_token, on: :create
  before_validation :set_default_expiry, on: :create

  validates :token, presence: true, uniqueness: true
  validates :expires_at, presence: true

  scope :active, -> { where("expires_at > ?", Time.current) }

  def expired?
    expires_at <= Time.current
  end

  private

  def generate_token
    self.token ||= SecureRandom.hex(32)
  end

  def set_default_expiry
    self.expires_at ||= 24.hours.from_now
  end
end
