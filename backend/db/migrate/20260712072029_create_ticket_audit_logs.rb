class CreateTicketAuditLogs < ActiveRecord::Migration[8.1]
  def change
    create_table :ticket_audit_logs do |t|
      t.references :ticket, null: false, foreign_key: true
      t.references :user, null: false, foreign_key: true
      t.string :from_status, null: false
      t.string :to_status, null: false

      t.timestamps
    end
  end
end
