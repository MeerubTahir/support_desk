module Api
  module V1
    class SessionsController < BaseController
      skip_before_action :authenticate_request, only: :create

      def create
        user = User.find_by(email: params[:email]&.downcase)

        if user&.authenticate(params[:password])
          api_token = user.api_tokens.create!
          render json: { token: api_token.token, user: user_payload(user) }, status: :created
        else
          render json: { error: "Invalid email or password" }, status: :unauthorized
        end
      end

      def destroy
        current_api_token&.destroy
        head :no_content
      end
    end
  end
end
