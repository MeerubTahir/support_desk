class CreateTickets < ActiveRecord::Migration[8.1]
  def change
    create_table :tickets do |t|
      t.string :subject, null: false
      t.text :description
      t.integer :status, null: false, default: 0
      t.integer :priority, null: false, default: 1
      t.references :assignee, null: true, foreign_key: { to_table: :users }
      t.string :requester_email, null: false

      t.timestamps
    end
    add_index :tickets, :status
    add_index :tickets, :priority
    add_index :tickets, :created_at
  end
end
