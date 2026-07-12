FactoryBot.define do
  factory :user do
    sequence(:email) { |n| "user#{n}@example.com" }
    name { Faker::Name.name }
    password { "password123" }
    role { :agent }

    trait :admin do
      role { :admin }
    end

    trait :agent do
      role { :agent }
    end
  end
end
