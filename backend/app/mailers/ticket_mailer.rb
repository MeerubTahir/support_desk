class TicketMailer < ApplicationMailer
  def created(ticket)
    @ticket = ticket
    mail(
      to: @ticket.requester_email,
      subject: "Ticket ##{@ticket.id} received: #{@ticket.subject}",
      body: "We received your ticket ##{@ticket.id} (#{@ticket.subject}). We'll follow up soon.",
      content_type: "text/plain"
    )
  end

  def assigned(ticket)
    @ticket = ticket
    mail(
      to: @ticket.assignee.email,
      subject: "Ticket ##{@ticket.id} assigned to you: #{@ticket.subject}",
      body: "Ticket ##{@ticket.id} (#{@ticket.subject}) has been assigned to you.",
      content_type: "text/plain"
    )
  end
end
