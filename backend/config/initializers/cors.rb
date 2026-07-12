# Read more: https://github.com/cyu/rack-cors

Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    # Comma-separated so both a Railway-assigned domain and a custom domain
    # can be allowed at once, e.g. "https://app.up.railway.app,https://app.example.com"
    origins ENV.fetch("FRONTEND_ORIGIN", "http://localhost:5173").split(",").map(&:strip)

    resource "/api/*",
      headers: :any,
      methods: %i[get post put patch delete options head],
      expose: %w[Authorization]
  end
end
