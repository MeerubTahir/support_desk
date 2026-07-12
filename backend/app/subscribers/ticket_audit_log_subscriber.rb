module TicketAuditLogSubscriber
  def self.attach!
    ActiveSupport::Notifications.subscribe("ticket.status_changed") do |*args|
      event = ActiveSupport::Notifications::Event.new(*args)
      payload = event.payload

      TicketAuditLog.create!(
        ticket_id: payload[:ticket_id],
        user_id: payload[:user_id],
        from_status: payload[:from_status],
        to_status: payload[:to_status]
      )
    end
  end
end
