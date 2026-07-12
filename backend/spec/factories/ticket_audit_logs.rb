FactoryBot.define do
  factory :ticket_audit_log do
    ticket
    user
    from_status { "open" }
    to_status { "in_progress" }
  end
end
