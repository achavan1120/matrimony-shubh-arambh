Feature: User registration
  As a new user
  I want to register an account
  So that I can access the matrimonial application

  Background:
    Given the database is clean

  Scenario: Register a new user successfully
    When I register with email "newuser@example.com" and password "Secret123" and full name "New User"
    Then the response status should be 200
    And the response should contain a token
    And the response should contain a user id
    And the response should contain the field "email" with value "newuser@example.com"
    And the response should contain the field "role" with value "MEMBER"

  Scenario: Reject registration with an existing email
    Given a user "taken@example.com" with password "Secret123" and full name "Taken User" is registered
    When I register with email "taken@example.com" and password "Other123" and full name "Another User"
    Then the response status should be 400
    And the response should contain the message "Email already registered"

  Scenario Outline: Reject registration with invalid input
    When I register with email "<email>" and password "<password>" and full name "<name>"
    Then the response status should be 400

    Examples:
      | email              | password  | name         |
      | not-an-email       | Secret123 | Valid Name   |
      | valid@example.com  | short     | Valid Name   |
      | valid2@example.com | Secret123 |              |