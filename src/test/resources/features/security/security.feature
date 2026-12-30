Feature: Authentication and authorization
  As a user
  I want protected endpoints to require a valid token
  So that private data is not accessible without authentication

  Background:
    Given the database is clean

  Scenario: Public health endpoint is accessible without authentication
    When I send an unauthenticated GET request to "/api/public/health"
    Then the response status should be 200
    And the response should contain the field "message" with value "Matrimonial API is healthy"

  Scenario: Protected endpoints require authentication
    When I send an unauthenticated GET request to "/api/profile/me"
    Then the response status should be 401

  Scenario: Invalid tokens are rejected
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    When I send a GET request to "/api/profile/me" with an invalid token
    Then the response status should be 401

  Scenario: A valid token grants access to protected endpoints
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    When I authenticate as "alice@example.com"
    And I send an authenticated GET request to "/api/chat/rooms"
    Then the response status should be 200

  Scenario: A non-participant cannot read private messages
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    And another user "bob@example.com" with password "Secret123" and full name "Bob" is registered
    And another user "carol@example.com" with password "Secret123" and full name "Carol" is registered
    When I create a chat room with the user registered as "bob@example.com"
    And I send the message "Private" to the chat room
    And I authenticate as "carol@example.com"
    When I fetch the messages in the chat room
    Then the response status should be 400
    And the response should contain the message "Not a participant of this chat room"

  Scenario: A non-participant cannot send a message
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    And another user "bob@example.com" with password "Secret123" and full name "Bob" is registered
    And another user "carol@example.com" with password "Secret123" and full name "Carol" is registered
    When I create a chat room with the user registered as "bob@example.com"
    And I authenticate as "carol@example.com"
    When I send the message "Hi" to the chat room
    Then the response status should be 400
    And the response should contain the message "Not a participant of this chat room"