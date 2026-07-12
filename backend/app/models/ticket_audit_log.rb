class TicketAuditLog < ApplicationRecord
  belongs_to :ticket
  belongs_to :user

  validates :from_status, :to_status, presence: true

  default_scope { order(created_at: :desc) }
end
