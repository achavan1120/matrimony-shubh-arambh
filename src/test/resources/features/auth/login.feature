Feature: User login
  As a registered user
  I want to log in with my credentials
  So that I can receive an authentication token

  Background:
    Given the database is clean

  Scenario: Login with valid credentials
    Given a user "login@example.com" with password "Secret123" and full name "Login User" is registered
    When I log in with email "login@example.com" and password "Secret123"
    Then the response status should be 200
    And the response should contain a token
    And the response should contain the field "email" with value "login@example.com"
    And the response should contain the field "role" with value "MEMBER"
    And the token should grant access to the authenticated chat endpoint

  Scenario: Reject login with an incorrect password
    Given a user "wrongpass@example.com" with password "Secret123" and full name "Wrong Pass" is registered
    When I log in with email "wrongpass@example.com" and password "WrongPass1"
    Then the response status should be 400

  Scenario: Reject login with an unregistered email
    When I log in with email "nobody@example.com" and password "Secret123"
    Then the response status should be 400

  Scenario: Reject login with missing credentials
    When I log in with email "" and password ""
    Then the response status should be 400