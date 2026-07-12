Rails.application.config.after_initialize do
  TicketAuditLogSubscriber.attach!
end
