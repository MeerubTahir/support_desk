require "sidekiq/web"
require "letter_opener_web"

Rails.application.routes.draw do
  # Reveal health status on /up that returns 200 if the app boots with no exceptions, otherwise 500.
  get "up" => "rails/health#show", as: :rails_health_check

  # API-only mode strips session middleware app-wide; Sidekiq::Web's Sinatra
  # app needs one for itself (CSRF token, flash), so give it its own here.
  Sidekiq::Web.use Rack::Session::Cookie, secret: Rails.application.secret_key_base, same_site: true

  if ENV["SIDEKIQ_USER"].present? && ENV["SIDEKIQ_PASSWORD"].present?
    Sidekiq::Web.use Rack::Auth::Basic do |user, password|
      ActiveSupport::SecurityUtils.secure_compare(user, ENV["SIDEKIQ_USER"]) &
        ActiveSupport::SecurityUtils.secure_compare(password, ENV["SIDEKIQ_PASSWORD"])
    end
  end
  mount Sidekiq::Web => "/sidekiq"

  # Browsable stand-in for real email delivery — see TicketNotificationJob /
  # config/environments/*.rb for why there's no real SMTP server here.
  if ENV["SIDEKIQ_USER"].present? && ENV["SIDEKIQ_PASSWORD"].present?
    LetterOpenerWeb::Engine.middleware.use Rack::Auth::Basic do |user, password|
      ActiveSupport::SecurityUtils.secure_compare(user, ENV["SIDEKIQ_USER"]) &
        ActiveSupport::SecurityUtils.secure_compare(password, ENV["SIDEKIQ_PASSWORD"])
    end
  end
  mount LetterOpenerWeb::Engine, at: "/letter_opener"

  namespace :api do
    namespace :v1 do
      resource :session, only: %i[create destroy], controller: "sessions"

      resources :tickets, only: %i[index show create update] do
        member do
          patch :assign
        end
        resources :comments, only: %i[create]
      end

      resources :users, only: %i[index]
    end
  end
end
