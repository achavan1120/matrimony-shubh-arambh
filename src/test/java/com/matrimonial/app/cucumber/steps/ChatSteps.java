package com.matrimonial.app.cucumber.steps;

import com.fasterxml.jackson.databind.JsonNode;
import com.matrimonial.app.cucumber.TestContext;
import com.matrimonial.app.cucumber.support.TestDatabase;
import io.cucumber.java.en.Then;
import io.cucumber.java.en.When;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

public class ChatSteps {

    @Autowired
    private ApiActions api;

    @Autowired
    private TestContext context;

    @Autowired
    private TestDatabase testDatabase;

    @When("I create a chat room with the user registered as {string}")
    public void createChatRoom(String email) throws Exception {
        createRoom(email);
    }

    @When("I try to create a chat room with the user registered as {string}")
    public void tryCreateChatRoom(String email) throws Exception {
        createRoom(email);
    }

    private void createRoom(String email) throws Exception {
        Long otherUserId = context.userIdFor(email);
        if (context.getRoomId() != null) {
            context.setPreviousRoomId(context.getRoomId());
        }
        ApiActions.ApiResult result = api.post("/api/chat/room/" + otherUserId,
                context.getAuthToken(), null);
        api.record(result);
        if (result.getStatus() == 200) {
            JsonNode node = JsonSupport.parse(result.getBody());
            context.setRoomId(node.get("id").asLong());
        }
    }

    @When("I send the message {string} to the chat room")
    public void sendMessage(String content) throws Exception {
        if (context.getRoomId() == null) {
            throw new IllegalStateException("No chat room is available");
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("chatRoomId", context.getRoomId());
        body.put("content", content);
        api.record(api.post("/api/chat/room/" + context.getRoomId() + "/send",
                context.getAuthToken(), body));
    }

    @When("I fetch the messages in the chat room")
    public void fetchMessages() throws Exception {
        if (context.getRoomId() == null) {
            throw new IllegalStateException("No chat room is available");
        }
        api.record(api.get("/api/chat/room/" + context.getRoomId() + "/messages",
                context.getAuthToken()));
    }

    @When("I block the user registered as {string}")
    public void blockUser(String email) throws Exception {
        api.record(api.post("/api/chat/block/" + context.userIdFor(email),
                context.getAuthToken(), null));
    }

    @Then("the chat room history should contain the message {string}")
    public void historyContainsMessage(String content) {
        JsonNode messages = JsonSupport.parse(context.getLastResponse());
        assertNotNull(messages, "Chat history is not valid JSON");
        assertTrue(messages.isArray(), "Chat history should be a JSON array. Response: "
                + context.getLastResponse());
        boolean found = false;
        for (JsonNode message : messages) {
            if (content.equals(message.path("content").asText())) {
                found = true;
                break;
            }
        }
        assertTrue(found, "Message '" + content + "' was not found in the chat history. Response: "
                + context.getLastResponse());
    }

    @Then("the chat room history should contain {int} messages")
    public void historyContainsMessages(int expectedCount) {
        JsonNode messages = JsonSupport.parse(context.getLastResponse());
        assertNotNull(messages, "Chat history is not valid JSON");
        assertTrue(messages.isArray(), "Chat history should be a JSON array. Response: "
                + context.getLastResponse());
        assertEquals(expectedCount, messages.size(),
                "Unexpected number of messages in the chat history. Response: "
                        + context.getLastResponse());
    }

    @Then("the first message in the chat room history should be {string}")
    public void firstMessageIs(String expected) {
        List<String> contents = messageContents();
        assertFalse(contents.isEmpty(), "Chat history is empty");
        assertEquals(expected, contents.get(0),
                "Unexpected first message. History: " + context.getLastResponse());
    }

    @Then("the last message in the chat room history should be {string}")
    public void lastMessageIs(String expected) {
        List<String> contents = messageContents();
        assertFalse(contents.isEmpty(), "Chat history is empty");
        assertEquals(expected, contents.get(contents.size() - 1),
                "Unexpected last message. History: " + context.getLastResponse());
    }

    @Then("the chat room id should not have changed")
    public void chatRoomIdShouldNotChange() {
        assertNotNull(context.getPreviousRoomId(), "No previous chat room id was recorded");
        assertEquals(context.getPreviousRoomId(), context.getRoomId(),
                "Creating an existing chat room returned a different room id");
    }

    @Then("the database should contain a chat room between the current user and {string}")
    public void databaseChatRoomExists(String email) {
        Long otherUserId = context.userIdFor(email);
        assertTrue(testDatabase.existsChatRoomBetween(context.getCurrentUserId(), otherUserId),
                "Expected a chat room between users " + context.getCurrentUserId() + " and "
                        + otherUserId + " in the database");
    }

    @Then("the database should not contain a chat room between the current user and {string}")
    public void databaseChatRoomAbsent(String email) {
        Long otherUserId = context.userIdFor(email);
        assertFalse(testDatabase.existsChatRoomBetween(context.getCurrentUserId(), otherUserId),
                "Expected no chat room between users " + context.getCurrentUserId() + " and "
                        + otherUserId + " in the database");
    }

    @Then("the database should contain the message {string} in the chat room")
    public void databaseContainsMessage(String content) {
        if (context.getRoomId() == null) {
            throw new IllegalStateException("No chat room is available");
        }
        assertTrue(testDatabase.countMessagesWithContent(context.getRoomId(), content) > 0,
                "Expected message '" + content + "' in the database for chat room "
                        + context.getRoomId());
    }

    @Then("the database should contain {int} messages in the chat room")
    public void databaseContainsMessages(int expectedCount) {
        if (context.getRoomId() == null) {
            throw new IllegalStateException("No chat room is available");
        }
        assertEquals(expectedCount, testDatabase.countMessages(context.getRoomId()),
                "Unexpected message count in the database for chat room " + context.getRoomId());
    }

    @Then("the database should show the current user blocked {string}")
    public void databaseBlocked(String email) {
        Long otherUserId = context.userIdFor(email);
        assertTrue(testDatabase.existsBlocked(context.getCurrentUserId(), otherUserId),
                "Expected a blocked record from user " + context.getCurrentUserId() + " to user "
                        + otherUserId + " in the database");
    }

    @Then("the database should show a blocked relationship between the current user and {string}")
    public void databaseBlockedRelationship(String email) {
        Long otherUserId = context.userIdFor(email);
        assertTrue(testDatabase.existsBlockedRelationship(context.getCurrentUserId(), otherUserId),
                "Expected a blocked relationship between users " + context.getCurrentUserId()
                        + " and " + otherUserId + " in the database");
    }

    private List<String> messageContents() {
        JsonNode messages = JsonSupport.parse(context.getLastResponse());
        assertNotNull(messages, "Chat history is not valid JSON");
        assertTrue(messages.isArray(), "Chat history should be a JSON array");
        List<String> contents = new ArrayList<>();
        for (JsonNode message : messages) {
            contents.add(message.path("content").asText());
        }
        return contents;
    }
}