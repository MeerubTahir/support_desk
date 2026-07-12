class Ability
  include CanCan::Ability

  def initialize(user)
    user ||= User.new

    if user.admin?
      can :manage, :all
    elsif user.agent?
      can :read, User
      can [ :read, :update ], Ticket, assignee_id: user.id
      can :read, Comment, ticket: { assignee_id: user.id }
      can :create, Comment, ticket: { assignee_id: user.id }
    end
  end
end
