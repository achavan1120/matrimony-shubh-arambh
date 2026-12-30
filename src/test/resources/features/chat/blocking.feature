Feature: Blocking users
  As a registered user
  I want to block another user
  So that blocked users cannot start a chat or send messages

  Background:
    Given the database is clean

  Scenario: A blocked user cannot start a chat
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    And another user "bob@example.com" with password "Secret123" and full name "Bob" is registered
    When I block the user registered as "bob@example.com"
    Then the response status should be 200
    And the database should show the current user blocked "bob@example.com"
    When I try to create a chat room with the user registered as "bob@example.com"
    Then the response status should be 400
    And the response should contain the message "Users are blocked"
    And the database should not contain a chat room between the current user and "bob@example.com"

  Scenario: Blocking is enforced in both directions
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    And another user "bob@example.com" with password "Secret123" and full name "Bob" is registered
    When I block the user registered as "bob@example.com"
    Then the response status should be 200
    And the database should show the current user blocked "bob@example.com"
    And I authenticate as "bob@example.com"
    When I try to create a chat room with the user registered as "alice@example.com"
    Then the response status should be 400
    And the response should contain the message "Users are blocked"
    And the database should show a blocked relationship between the current user and "alice@example.com"
    And the database should not contain a chat room between the current user and "alice@example.com"

  Scenario: A blocked user cannot send a message to an existing room
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    And another user "bob@example.com" with password "Secret123" and full name "Bob" is registered
    When I create a chat room with the user registered as "bob@example.com"
    And I send the message "Hello" to the chat room
    And I block the user registered as "bob@example.com"
    And the database should show the current user blocked "bob@example.com"
    And I authenticate as "bob@example.com"
    When I send the message "Hi Alice" to the chat room
    Then the response status should be 400
    And the response should contain the message "Users are blocked"
    And the database should contain the message "Hello" in the chat room

  Scenario: A blocked user cannot read messages from the room
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    And another user "bob@example.com" with password "Secret123" and full name "Bob" is registered
    When I create a chat room with the user registered as "bob@example.com"
    And I send the message "Hello" to the chat room
    And I block the user registered as "bob@example.com"
    And the database should show the current user blocked "bob@example.com"
    And I authenticate as "bob@example.com"
    When I fetch the messages in the chat room
    Then the response status should be 400
    And the response should contain the message "Users are blocked"
    And the database should contain the message "Hello" in the chat room