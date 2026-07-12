module Tickets
  class CreateTicket
    def initialize(params:)
      @params = params
    end

    def call
      ticket = Ticket.new(@params)

      ActiveRecord::Base.transaction do
        ticket.save!
      end
      # Enqueued after commit — see Tickets::AssignTicket for why.
      TicketNotificationJob.perform_later(ticket.id, "created")

      ticket
    end
  end
end
