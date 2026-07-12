module Api
  module V1
    class CommentsController < BaseController
      def create
        ticket = Ticket.find(params[:ticket_id])
        comment = ticket.comments.new(comment_params.merge(author: current_user))
        authorize! :create, comment

        comment.save!
        render json: comment_payload(comment), status: :created
      end

      private

      def comment_params
        params.require(:comment).permit(:body)
      end

      def comment_payload(comment)
        {
          id: comment.id,
          body: comment.body,
          author: { id: comment.author.id, name: comment.author.name },
          created_at: comment.created_at
        }
      end
    end
  end
end
