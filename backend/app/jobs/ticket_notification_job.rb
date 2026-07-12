class TicketNotificationJob < ApplicationJob
  queue_as :default

  def perform(ticket_id, event)
    ticket = Ticket.find(ticket_id)

    mail =
      case event
      when "created" then TicketMailer.created(ticket)
      when "assigned" then TicketMailer.assigned(ticket)
      else raise ArgumentError, "Unknown ticket notification event: #{event}"
      end

    mail.deliver_now
    Rails.logger.info("[TicketNotificationJob] would send email to #{Array(mail.to).join(', ')} — #{mail.subject}")
  end
end
