package com.matrimonial.app.cucumber.steps;

import com.matrimonial.app.cucumber.TestContext;
import com.matrimonial.app.cucumber.support.TestDatabase;
import io.cucumber.datatable.DataTable;
import io.cucumber.java.en.Then;
import io.cucumber.java.en.When;
import org.springframework.beans.factory.annotation.Autowired;

import static org.junit.jupiter.api.Assertions.assertFalse;

import java.util.LinkedHashMap;
import java.util.Map;

public class ProfileSteps {

    @Autowired
    private ApiActions api;

    @Autowired
    private TestContext context;

    @Autowired
    private TestDatabase testDatabase;

    @When("I create my profile with")
    @When("I create my profile with:")
    public void createMyProfile(DataTable table) throws Exception {
        sendProfile(table);
    }

    @When("I update my profile with")
    @When("I update my profile with:")
    public void updateMyProfile(DataTable table) throws Exception {
        sendProfile(table);
    }

    private void sendProfile(DataTable table) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        for (Map<String, String> row : table.asMaps(String.class, String.class)) {
            String field = row.get("field");
            String value = row.get("value");
            if (field == null || field.isBlank() || value == null) {
                continue;
            }
            if ("age".equals(field)) {
                body.put(field, Integer.valueOf(value.trim()));
            } else {
                body.put(field, value);
            }
        }
        api.record(api.post("/api/profile", context.getAuthToken(), body));
    }

    @When("I get my profile")
    public void getMyProfile() throws Exception {
        api.record(api.get("/api/profile/me", context.getAuthToken()));
    }

    @When("I get the profile of the user registered as {string}")
    public void getProfileOfUser(String email) throws Exception {
        api.record(api.get("/api/profile/" + context.userIdFor(email), context.getAuthToken()));
    }

    @When("I delete my profile")
    public void deleteMyProfile() throws Exception {
        api.record(api.delete("/api/profile/me", context.getAuthToken()));
    }

    @Then("the database should not contain a profile for the current user")
    public void databaseProfileAbsent() {
        assertFalse(testDatabase.profileExists(context.getCurrentUserId()),
                "Expected the profile for user " + context.getCurrentUserId()
                        + " to be absent from the database");
    }
}