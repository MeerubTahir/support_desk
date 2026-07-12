puts "Seeding users..."

admin = User.find_or_create_by!(email: "admin@supportdesk.test") do |u|
  u.name = "Priya Sharma"
  u.password = "password123"
  u.role = :admin
end

agent1 = User.find_or_create_by!(email: "agent1@supportdesk.test") do |u|
  u.name = "Jordan Lee"
  u.password = "password123"
  u.role = :agent
end

agent2 = User.find_or_create_by!(email: "agent2@supportdesk.test") do |u|
  u.name = "Sam Rivera"
  u.password = "password123"
  u.role = :agent
end

if Ticket.count.zero?
  puts "Seeding tickets..."

  Ticket.create!(
    subject: "Printer on 3rd floor is jammed",
    description: "Paper keeps jamming on tray 2, tried the usual reset with no luck.",
    status: :open, priority: :high, requester_email: "front.desk@acme.test"
  )

  Ticket.create!(
    subject: "Cannot reset VPN password",
    description: "The password reset link expires immediately after clicking it.",
    status: :open, priority: :medium, requester_email: "rlee@acme.test", assignee: agent1
  )

  Ticket.create!(
    subject: "New hire laptop request",
    description: "Need a laptop provisioned and ready before start date on Monday.",
    status: :open, priority: :low, requester_email: "hr@acme.test", assignee: agent2
  )

  t4 = Ticket.create!(
    subject: "Email sync failing on mobile",
    description: "Outlook app shows a sync error since this morning.",
    status: :in_progress, priority: :high, requester_email: "cwhite@acme.test", assignee: agent1
  )
  t4.comments.create!(author: agent1, body: "Checked the mail server logs — looks like an auth token expiry. Investigating.")

  Ticket.create!(
    subject: "Shared drive permissions incorrect",
    description: "The finance folder isn't visible to new team members.",
    status: :in_progress, priority: :medium, requester_email: "finance@acme.test", assignee: agent2
  )

  t6 = Ticket.create!(
    subject: "Conference room display not pairing",
    description: "HDMI adapter in Room 4B isn't being detected by laptops.",
    status: :in_progress, priority: :low, requester_email: "facilities@acme.test", assignee: agent1
  )
  Tickets::ChangeStatus.new(ticket: t6, new_status: "resolved", changed_by: agent1).call
  t6.comments.create!(author: agent1, body: "Replaced the adapter and tested with two laptops — working now.")

  t7 = Ticket.create!(
    subject: "Password manager license request",
    description: "Need a seat provisioned for the new contractor starting this week.",
    status: :in_progress, priority: :medium, requester_email: "it-requests@acme.test", assignee: agent2
  )
  Tickets::ChangeStatus.new(ticket: t7, new_status: "resolved", changed_by: agent2).call
  t7.comments.create!(author: agent2, body: "License seat assigned and confirmed working with the contractor.")

  t8 = Ticket.create!(
    subject: "Duplicate ticket — office wifi",
    description: "Duplicate of an earlier report, closing this one out.",
    status: :in_progress, priority: :low, requester_email: "ops@acme.test", assignee: agent1
  )
  Tickets::ChangeStatus.new(ticket: t8, new_status: "closed", changed_by: admin).call

  Ticket.create!(
    subject: "Office wifi dropping intermittently",
    description: "Multiple reports of dropped connections from the 2nd floor since yesterday.",
    status: :open, priority: :high, requester_email: "facilities@acme.test"
  )

  puts "Seeded #{Ticket.count} tickets."
else
  puts "Tickets already present, skipping ticket seed."
end

puts <<~CREDS

  Seed complete. Log in with:
    admin: admin@supportdesk.test / password123
    agent: agent1@supportdesk.test / password123
    agent: agent2@supportdesk.test / password123
CREDS
