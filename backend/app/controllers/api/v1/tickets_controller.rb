module Api
  module V1
    class TicketsController < BaseController
      def index
        scope = Ticket.accessible_by(current_ability).includes(:assignee)
        q = scope.ransack(ransack_params)
        q.sorts = params[:sort].presence || "created_at desc"

        pagy, tickets = pagy(q.result, items: params[:per_page])

        render json: {
          tickets: tickets.map { |ticket| ticket_payload(ticket) },
          meta: pagy_meta(pagy)
        }
      end

      def show
        ticket = find_ticket
        authorize! :read, ticket
        render json: ticket_payload(ticket, include_comments: true, include_audit_log: true)
      end

      def create
        authorize! :create, Ticket
        ticket = Tickets::CreateTicket.new(params: ticket_create_params).call
        render json: ticket_payload(ticket), status: :created
      end

      def update
        ticket = find_ticket
        authorize! :update, ticket

        new_status = params.dig(:ticket, :status)
        ticket = Tickets::ChangeStatus.new(ticket: ticket, new_status: new_status, changed_by: current_user).call if new_status.present?

        if current_user.admin?
          editable = ticket_update_params
          ticket.update!(editable) if editable.any?
        end

        render json: ticket_payload(ticket.reload)
      end

      def assign
        ticket = find_ticket
        return render json: { error: "Only admins can reassign tickets" }, status: :forbidden unless current_user.admin?

        agent = User.agent.find(params[:agent_id])
        ticket = Tickets::AssignTicket.new(ticket: ticket, agent: agent).call
        render json: ticket_payload(ticket.reload)
      end

      private

      def find_ticket
        Ticket.find(params[:id])
      end

      # Ransack hands enum `_eq` params straight to the DB's integer-type
      # caster, which silently does `"high".to_i => 0` instead of mapping the
      # enum name to its value (only "open"/"low" — both index 0 — happened
      # to work by coincidence). Translate enum names to their integers
      # ourselves before Ransack ever sees them.
      def ransack_params
        q = params[:q].present? ? params[:q].to_unsafe_h.dup : {}
        q["status_eq"] = Ticket.statuses[q["status_eq"]] if q["status_eq"].present?
        q["priority_eq"] = Ticket.priorities[q["priority_eq"]] if q["priority_eq"].present?
        q
      end

      def ticket_create_params
        params.require(:ticket).permit(:subject, :description, :priority, :requester_email, :assignee_id)
      end

      def ticket_update_params
        params.require(:ticket).permit(:subject, :description, :priority, :requester_email).to_h.compact
      end

      def ticket_payload(ticket, include_comments: false, include_audit_log: false)
        payload = {
          id: ticket.id,
          subject: ticket.subject,
          description: ticket.description,
          status: ticket.status,
          priority: ticket.priority,
          requester_email: ticket.requester_email,
          assignee: ticket.assignee && { id: ticket.assignee.id, name: ticket.assignee.name, email: ticket.assignee.email },
          created_at: ticket.created_at,
          updated_at: ticket.updated_at
        }

        if include_comments
          payload[:comments] = ticket.comments.order(:created_at).map do |comment|
            {
              id: comment.id,
              body: comment.body,
              author: { id: comment.author.id, name: comment.author.name },
              created_at: comment.created_at
            }
          end
        end

        if include_audit_log
          payload[:audit_log] = ticket.ticket_audit_logs.map do |log|
            {
              id: log.id,
              from_status: log.from_status,
              to_status: log.to_status,
              user: { id: log.user.id, name: log.user.name },
              created_at: log.created_at
            }
          end
        end

        payload
      end
    end
  end
end
