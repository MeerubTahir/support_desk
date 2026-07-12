module Tickets
  class AssignTicket
    def initialize(ticket:, agent:)
      @ticket = ticket
      @agent = agent
    end

    def call
      ActiveRecord::Base.transaction do
        @ticket.update!(assignee: @agent, status: :in_progress)
      end
      # Enqueued after commit — Sidekiq can dequeue and run this before the
      # transaction above is visible to other connections otherwise, causing
      # the job to read a stale (pre-assignment) ticket.
      TicketNotificationJob.perform_later(@ticket.id, "assigned")
      @ticket
    end
  end
end
