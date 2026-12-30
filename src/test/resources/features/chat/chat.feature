Feature: Chat rooms and messaging
  As a registered user
  I want to create chat rooms and exchange messages
  So that I can communicate with other users

  Background:
    Given the database is clean

  Scenario: Create a chat room and exchange messages
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    And another user "bob@example.com" with password "Secret123" and full name "Bob" is registered
    When I create a chat room with the user registered as "bob@example.com"
    Then the response status should be 200
    And the database should contain a chat room between the current user and "bob@example.com"
    When I send the message "Hello Bob" to the chat room
    Then the response status should be 200
    And the database should contain the message "Hello Bob" in the chat room
    When I fetch the messages in the chat room
    Then the response status should be 200
    And the chat room history should contain the message "Hello Bob"
    And the chat room history should contain 1 messages

  Scenario: Reusing a chat room returns the same room
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    And another user "bob@example.com" with password "Secret123" and full name "Bob" is registered
    When I create a chat room with the user registered as "bob@example.com"
    Then the response status should be 200
    When I create a chat room with the user registered as "bob@example.com"
    Then the response status should be 200
    And the chat room id should not have changed

  Scenario: A user cannot send a message to a room they are not part of
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    And another user "bob@example.com" with password "Secret123" and full name "Bob" is registered
    And another user "carol@example.com" with password "Secret123" and full name "Carol" is registered
    When I create a chat room with the user registered as "bob@example.com"
    And I send the message "Secret" to the chat room
    And I authenticate as "carol@example.com"
    When I fetch the messages in the chat room
    Then the response status should be 400
    And the response should contain the message "Not a participant of this chat room"

  Scenario: Messages are ordered chronologically
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    And another user "bob@example.com" with password "Secret123" and full name "Bob" is registered
    When I create a chat room with the user registered as "bob@example.com"
    And I send the message "First message" to the chat room
    And I authenticate as "bob@example.com"
    And I send the message "Reply from Bob" to the chat room
    When I fetch the messages in the chat room
    Then the response status should be 200
    And the database should contain 2 messages in the chat room
    And the first message in the chat room history should be "First message"
    And the last message in the chat room history should be "Reply from Bob"
    And the chat room history should contain 2 messages