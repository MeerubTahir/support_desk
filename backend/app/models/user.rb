class User < ApplicationRecord
  has_secure_password

  enum :role, { admin: 0, agent: 1 }

  has_many :api_tokens, dependent: :destroy
  has_many :assigned_tickets, class_name: "Ticket", foreign_key: :assignee_id, inverse_of: :assignee, dependent: :nullify
  has_many :comments, foreign_key: :author_id, inverse_of: :author, dependent: :destroy
  has_many :ticket_audit_logs, dependent: :destroy

  before_validation { self.email = email&.downcase&.strip }

  validates :email, presence: true, uniqueness: true,
                     format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :name, presence: true
end
