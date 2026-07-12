FactoryBot.define do
  factory :comment do
    ticket
    author factory: :user
    body { Faker::Lorem.paragraph }
  end
end
