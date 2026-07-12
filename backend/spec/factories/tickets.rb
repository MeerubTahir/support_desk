FactoryBot.define do
  factory :ticket do
    subject { Faker::Lorem.sentence(word_count: 4) }
    description { Faker::Lorem.paragraph }
    status { :open }
    priority { :medium }
    requester_email { Faker::Internet.email }
    assignee { nil }
  end
end
