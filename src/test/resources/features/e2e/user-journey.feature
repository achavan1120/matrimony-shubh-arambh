Feature: End-to-end user journey (UI to backend)
  As a matrimony app user
  I want to complete the full flow from registration to chatting
  So that I can connect with potential matches

  Background:
    Given the database is clean

  Scenario: Complete user journey - register, profile, search, chat
    # Register male and female users
    Given a user "male1@example.com" with password "Secret123" and full name "Rahul Sharma" is registered
    And a user "female1@example.com" with password "Secret123" and full name "Priya Patel" is registered
    # Male creates profile
    When I authenticate as "male1@example.com"
    And I create my profile with:
      | field    | value       |
      | fullName | Rahul Sharma |
      | age      | 28          |
      | gender   | Male        |
      | religion | Hindu       |
      | city     | Mumbai      |
      | state    | Maharashtra |
    Then the response status should be 200
    # Female creates profile
    When I authenticate as "female1@example.com"
    And I create my profile with:
      | field    | value       |
      | fullName | Priya Patel |
      | age      | 26          |
      | gender   | Female      |
      | religion | Hindu       |
      | city     | Mumbai      |
      | state    | Maharashtra |
    Then the response status should be 200
    # Female searches for matches
    When I authenticate as "female1@example.com"
    And I send an authenticated GET request to "/api/discovery/search"
    Then the response status should be 200
    # Male creates chat room with female
    When I authenticate as "male1@example.com"
    And I create a chat room with the user registered as "female1@example.com"
    Then the response status should be 200
    # Male sends a message
    When I send the message "Hello! Nice to connect with you." to the chat room
    Then the response status should be 200
    # Male fetches messages to verify
    When I fetch the messages in the chat room
    Then the response status should be 200
    And the chat room history should contain the message "Hello! Nice to connect with you."
    # Female reads messages
    When I authenticate as "female1@example.com"
    And I fetch the messages in the chat room
    Then the response status should be 200
    And the chat room history should contain the message "Hello! Nice to connect with you."

  Scenario: Password validation rejects weak passwords
    When I register with email "weak@example.com" and password "weak" and full name "Weak User"
    Then the response status should be 400

  Scenario: Cannot chat with yourself
    Given a user "self@example.com" with password "Secret123" and full name "Self User" is registered
    When I authenticate as "self@example.com"
    And I create my profile with:
      | field    | value     |
      | fullName | Self User |
      | age      | 25        |
      | gender   | Male      |
      | religion | Hindu     |
      | city     | Pune      |
    Then the response status should be 200
    When I try to create a chat room with the user registered as "self@example.com"
    Then the response status should be 400
    And the response should contain the message "Cannot create a chat room with yourself"