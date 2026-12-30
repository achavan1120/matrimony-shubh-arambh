package com.matrimonial.app.cucumber.steps;

import com.fasterxml.jackson.databind.JsonNode;
import com.matrimonial.app.cucumber.TestContext;
import com.matrimonial.app.cucumber.support.TestDatabase;
import io.cucumber.java.en.Given;
import io.cucumber.java.en.Then;
import io.cucumber.java.en.When;
import org.springframework.beans.factory.annotation.Autowired;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

public class CommonSteps {

    @Autowired
    private ApiActions api;

    @Autowired
    private TestContext context;

    @Autowired
    private TestDatabase testDatabase;

    @Given("the database is clean")
    public void databaseIsClean() {
        testDatabase.clean();
        context.reset();
    }

    @Given("a user {string} with password {string} and full name {string} is registered")
    public void registerUser(String email, String password, String fullName) throws Exception {
        register(email, password, fullName, true);
    }

    @Given("another user {string} with password {string} and full name {string} is registered")
    public void registerAnotherUser(String email, String password, String fullName) throws Exception {
        register(email, password, fullName, false);
    }

    @When("I register with email {string} and password {string} and full name {string}")
    public void registerWithCredentials(String email, String password, String fullName) throws Exception {
        register(email, password, fullName, true);
    }

    private void register(String email, String password, String fullName, boolean setCurrent) throws Exception {
        ApiActions.ApiResult result = api.postRaw("/api/auth/register", null,
                api.authBody(email, password, fullName));
        api.record(result);
        if (result.getStatus() == 200) {
            JsonNode node = JsonSupport.parse(result.getBody());
            context.storeUser(email, password, node.get("userId").asLong(),
                    node.get("token").asText(), setCurrent);
        }
    }

    @When("I log in with email {string} and password {string}")
    public void login(String email, String password) throws Exception {
        ApiActions.ApiResult result = api.postRaw("/api/auth/login", null, api.loginBody(email, password));
        api.record(result);
        if (result.getStatus() == 200) {
            JsonNode node = JsonSupport.parse(result.getBody());
            context.storeUser(email, password, node.get("userId").asLong(),
                    node.get("token").asText(), true);
        }
    }

    @When("I authenticate as {string}")
    public void authenticateAs(String email) throws Exception {
        login(email, context.passwordFor(email));
    }

    @When("I am authenticated")
    public void authenticated() {
        if (context.getAuthToken() == null) {
            throw new IllegalStateException("No authenticated user. Use 'I authenticate as <email>' first.");
        }
    }

    @When("I send an unauthenticated GET request to {string}")
    public void unauthenticatedGet(String path) throws Exception {
        api.record(api.get(path, null));
    }

    @When("I send a GET request to {string} with an invalid token")
    public void getWithInvalidToken(String path) throws Exception {
        api.record(api.get(path, "invalid-token"));
    }

    @When("I send an authenticated GET request to {string}")
    public void authenticatedGet(String path) throws Exception {
        api.record(api.get(path, context.getAuthToken()));
    }

    @Then("the response status should be {int}")
    public void responseStatus(int expectedStatus) {
        if (context.getLastStatus() != expectedStatus) {
            throw new AssertionError("Expected HTTP " + expectedStatus + " but got "
                    + context.getLastStatus() + ". Response: " + context.getLastResponse());
        }
    }

    @Then("the response should contain a token")
    public void responseContainsToken() {
        JsonNode token = JsonSupport.read(context.getLastResponse(), "token");
        assertNotNull(token, "Response does not contain a token");
        assertFalse(token.asText().isEmpty(), "Response token is empty");
    }

    @Then("the response should contain a user id")
    public void responseContainsUserId() {
        JsonNode userId = JsonSupport.read(context.getLastResponse(), "userId");
        assertNotNull(userId, "Response does not contain a user id");
    }

    @Then("the response should contain the field {string} with value {string}")
    public void responseFieldValue(String field, String expected) {
        JsonNode actual = JsonSupport.read(context.getLastResponse(), field);
        assertNotNull(actual, "Response does not contain field: " + field);
        assertEquals(expected, actual.asText(),
                "Unexpected value for field " + field + ". Response: " + context.getLastResponse());
    }

    @Then("the response should contain the message {string}")
    public void responseMessage(String expected) {
        JsonNode actual = JsonSupport.read(context.getLastResponse(), "message");
        assertNotNull(actual, "Response does not contain a message");
        assertEquals(expected, actual.asText(),
                "Unexpected response message. Response: " + context.getLastResponse());
    }

    @Then("the token should grant access to the authenticated chat endpoint")
    public void tokenGrantsAccess() throws Exception {
        ApiActions.ApiResult result = api.get("/api/chat/rooms", context.getAuthToken());
        if (result.getStatus() != 200) {
            throw new AssertionError("Token was not accepted by the chat endpoint. HTTP "
                    + result.getStatus() + ". Response: " + result.getBody());
        }
    }
}