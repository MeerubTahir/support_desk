module Api
  module V1
    class BaseController < ApplicationController
      include CanCan::ControllerAdditions
      include Pagy::Backend

      before_action :authenticate_request

      rescue_from CanCan::AccessDenied do |exception|
        render json: { error: exception.message }, status: :forbidden
      end

      rescue_from ActiveRecord::RecordNotFound do |exception|
        render json: { error: exception.message }, status: :not_found
      end

      rescue_from ActiveRecord::RecordInvalid do |exception|
        render json: { errors: exception.record.errors.full_messages }, status: :unprocessable_entity
      end

      private

      def authenticate_request
        token_value = request.headers["Authorization"]&.split(" ")&.last
        @current_api_token = ApiToken.active.find_by(token: token_value)

        if @current_api_token
          @current_user = @current_api_token.user
        else
          render json: { error: "Unauthorized" }, status: :unauthorized
        end
      end

      def current_user
        @current_user
      end

      def current_api_token
        @current_api_token
      end

      def user_payload(user)
        { id: user.id, email: user.email, name: user.name, role: user.role }
      end

      def pagy_meta(pagy)
        { page: pagy.page, items: pagy.vars[:items], count: pagy.count, pages: pagy.pages }
      end
    end
  end
end
