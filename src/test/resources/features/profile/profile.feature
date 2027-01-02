Feature: Profile management
  As a registered user
  I want to create, view, update and delete my profile
  So that others can find my matrimonial details

  Background:
    Given the database is clean

  Scenario: Create and retrieve my profile
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    When I create my profile with:
      | field     | value             |
      | fullName  | Alice Johnson     |
      | age       | 28                |
      | gender    | Female            |
      | religion  | Hindu             |
      | caste     | Brahmin           |
      | education | Bachelor's Degree |
      | occupation| Engineer          |
      | city      | Mumbai            |
      | state     | Maharashtra       |
      | phone     | 9876543210        |
      | bio       | Software engineer |
    Then the response status should be 200
    And the response should contain the field "fullName" with value "Alice Johnson"
    And the response should contain the field "age" with value "28"
    And the response should contain the field "city" with value "Mumbai"
    When I get my profile
    Then the response status should be 200
    And the response should contain the field "fullName" with value "Alice Johnson"
    And the response should contain the field "email" with value "alice@example.com"

  Scenario: Update my profile
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    When I create my profile with:
      | field    | value             |
      | fullName | Alice Johnson     |
      | age      | 28                |
      | gender   | Female            |
      | religion | Hindu             |
      | city     | Mumbai            |
    When I update my profile with:
      | field | value |
      | city  | Pune  |
      | bio   | Updated bio |
    Then the response status should be 200
    When I get my profile
    Then the response status should be 200
    And the response should contain the field "city" with value "Pune"
    And the response should contain the field "bio" with value "Updated bio"
    And the response should contain the field "fullName" with value "Alice Johnson"

  Scenario: View another user's profile
    Given a user "alice@example.com" with password "Secret123" and full name "Alice" is registered
    And another user "bob@example.com" with password "Secret123" and full name "Bob" is registered
    When I create my profile with:
      | field    | value     |
      | fullName | Alice     |
      | age      | 30        |
      | gender   | Female    |
      | religion | Hindu     |
    When I authenticate as "bob@example.com"
    When I create my profile with:
      | field    | value   |
      | fullName | Bob     |
      | age      | 32      |
      | gender   | Male    |
      | religion | Muslim |
    And I authenticate as "alice@example.com"
    When I get the profile of the user registered as "bob@example.com"
    Then the response status should be 200
    And the response should contain the field "fullName" with value "Bob"
    And the response should contain the field "email" with value "bob@example.com"

  Scenario Outline: Accept profile ages within the allowed range
    Given a user "ageuser@example.com" with password "Secret123" and full name "Age User" is registered
    When I create my profile with:
      | field | value |
      | fullName | Age User |
      | age      | <age>    |
      | gender   | Male     |
      | religion | Hindu   |
    Then the response status should be 200

    Examples:
      | age |
      | 18  |
      | 100 |

  Scenario: Reject a profile with an age below 18
    Given a user "minor@example.com" with password "Secret123" and full name "Minor User" is registered
    When I create my profile with:
      | field    | value     |
      | fullName | Minor User |
      | age      | 17        |
      | gender   | Male      |
      | religion | Hindu     |
    Then the response status should be 400

  Scenario: Reject a profile with an age above 100
    Given a user "tooold@example.com" with password "Secret123" and full name "Too Old User" is registered
    When I create my profile with:
      | field    | value     |
      | fullName | Too Old   |
      | age      | 101       |
      | gender   | Male      |
      | religion | Hindu     |
    Then the response status should be 400

  Scenario: Reject a profile with an invalid phone number
    Given a user "badphone@example.com" with password "Secret123" and full name "Bad Phone" is registered
    When I create my profile with:
      | field    | value     |
      | fullName | Bad Phone |
      | age      | 25        |
      | gender   | Male      |
      | religion | Hindu     |
      | phone    | 123       |
    Then the response status should be 400

  Scenario: Reject a profile missing required fields
    Given a user "missing@example.com" with password "Secret123" and full name "Missing" is registered
    When I create my profile with:
      | field    | value |
      | age      | 25    |
      | gender   | Male  |
      | religion | Hindu |
    Then the response status should be 400

Scenario: Reject a profile update with an invalid age
    Given a user "invalidage@example.com" with password "Secret123" and full name "Invalid Age" is registered
    When I create my profile with:
      | field    | value     |
      | fullName | Invalid Age |
      | age      | 25        |
      | gender   | Male      |
      | religion | Hindu     |
      | city     | Mumbai    |
    When I update my profile with:
      | field    | value     |
      | fullName | Invalid Age |
      | age      | 17        |
      | gender   | Male      |
      | religion | Hindu     |
      | city     | Mumbai    |
    Then the response status should be 400

  Scenario: Registration creates initial profile with registration details
    Given a user "newuser@example.com" with password "Secret123" and full name "New User" is registered
    When I get my profile
    Then the response status should be 200
    And the response should contain the field "fullName" with value "New User"

  Scenario: Delete my profile
    Given a user "delete@example.com" with password "Secret123" and full name "Delete Me" is registered
    When I create my profile with:
      | field    | value     |
      | fullName | Delete Me |
      | age      | 40        |
      | gender   | Female    |
      | religion | Christian |
      | city     | Delhi     |
    When I delete my profile
    Then the response status should be 200
    When I get my profile
    Then the response status should be 400
    And the response should contain the message "Profile not found"
    And the database should not contain a profile for the current user