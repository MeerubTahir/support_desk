module Tickets
  class ChangeStatus
    def initialize(ticket:, new_status:, changed_by:)
      @ticket = ticket
      @new_status = new_status.to_s
      @changed_by = changed_by
    end

    def call
      from_status = @ticket.status

      ActiveRecord::Base.transaction do
        @ticket.update!(status: @new_status)

        ActiveSupport::Notifications.instrument(
          "ticket.status_changed",
          ticket_id: @ticket.id,
          user_id: @changed_by.id,
          from_status: from_status,
          to_status: @ticket.status
        )
      end

      @ticket
    end
  end
end
