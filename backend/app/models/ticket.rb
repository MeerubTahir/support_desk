class Ticket < ApplicationRecord
  enum :status, { open: 0, in_progress: 1, resolved: 2, closed: 3 }
  enum :priority, { low: 0, medium: 1, high: 2 }

  belongs_to :assignee, class_name: "User", optional: true
  has_many :comments, dependent: :destroy
  has_many :ticket_audit_logs, dependent: :destroy

  validates :subject, presence: true
  validates :requester_email, presence: true,
                               format: { with: URI::MailTo::EMAIL_REGEXP }

  def self.ransackable_attributes(_auth_object = nil)
    %w[status priority assignee_id created_at subject description]
  end

  def self.ransackable_associations(_auth_object = nil)
    []
  end
end
