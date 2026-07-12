class TicketMailer < ApplicationMailer
  def created(ticket)
    @ticket = ticket
    mail(
      to: @ticket.requester_email,
      subject: "Ticket ##{@ticket.id} received: #{@ticket.subject}",
      body: html_body("We received your ticket ##{@ticket.id} (#{escape(@ticket.subject)}). We'll follow up soon."),
      content_type: "text/html"
    )
  end

  def assigned(ticket)
    @ticket = ticket
    mail(
      to: @ticket.assignee.email,
      subject: "Ticket ##{@ticket.id} assigned to you: #{@ticket.subject}",
      body: html_body("Ticket ##{@ticket.id} (#{escape(@ticket.subject)}) has been assigned to you."),
      content_type: "text/html"
    )
  end

  private

  def ticket_url
    # FRONTEND_ORIGIN may be a comma-separated list (see config/initializers/cors.rb) —
    # a mailer link needs exactly one, so use the first as the canonical app URL.
    origin = ENV.fetch("FRONTEND_ORIGIN", "http://localhost:5173").split(",").first.strip
    "#{origin}/tickets/#{@ticket.id}"
  end

  def escape(text)
    CGI.escapeHTML(text.to_s)
  end

  def html_body(message)
    <<~HTML
      <p>#{message}</p>
      <p><a href="#{ticket_url}">View ticket ##{@ticket.id}</a></p>
    HTML
  end
end
