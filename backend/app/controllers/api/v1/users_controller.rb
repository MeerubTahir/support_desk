module Api
  module V1
    class UsersController < BaseController
      def index
        authorize! :read, User
        users = User.agent.order(:name)
        render json: { users: users.map { |user| user_payload(user) } }
      end
    end
  end
end
